from decimal import Decimal
import hashlib
import hmac
import io
import re
from django.conf import settings
from django.db.models import F, Sum
from django.db.models.functions import TruncMonth
from django.http import HttpResponse
from rest_framework import serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Notification, WhatsAppMessage, notify
from apps.accounts.models import Customer, log_audit
from apps.accounts.permissions import ModulePermission
from apps.catalog.models import Product
from apps.purchasing.models import Purchase, Supplier
from apps.sales.models import DirectSale, Expense, Order, OrderItem
from apps.sales.views import OrderSerializer, create_order_atomic
from apps.accounting.models import FinancialAccount, OperatingExpense


class WhatsAppMessageSerializer(serializers.ModelSerializer):
    linked_order_no = serializers.CharField(source="linked_order.order_no", read_only=True)

    class Meta:
        model = WhatsAppMessage
        fields = [
            "id", "wa_message_id", "phone", "customer_name", "customer",
            "message_body", "parsed_payload", "status", "linked_order", "linked_order_no",
            "internal_notes", "received_at",
        ]


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "title", "message", "category", "link", "is_read", "created_at"]


def parse_whatsapp_order_text(text: str):
    """
    Attempts to parse structured BinFahad Fabric's WhatsApp order messages.
    Returns (parsed_dict, confident_bool). If uncertain, flags for manual review.
    """
    lines = [l.strip() for l in (text or "").splitlines() if l.strip()]
    parsed = {"items": [], "raw_lines": lines}
    for line in lines:
        if line.lower().startswith("name:"):
            parsed["customer_name"] = line.split(":", 1)[1].strip()
        elif line.lower().startswith("address:"):
            parsed["address"] = line.split(":", 1)[1].strip()
        elif line.lower().startswith("city:"):
            parsed["city"] = line.split(":", 1)[1].strip()
        # Match "SKU: FA-BOS-100" or "Qty: 2"
        sku_m = re.search(r"(FA-[A-Z0-9-]+)", line, re.I)
        if sku_m:
            prod = Product.objects.filter(sku__iexact=sku_m.group(1)).first()
            if prod:
                qty_m = re.search(r"qty[:\s]*(\d+)", line, re.I)
                parsed["items"].append({"product": prod.id, "product_name": prod.name, "quantity": int(qty_m.group(1)) if qty_m else 1})
    confident = bool(parsed["items"] and parsed.get("address"))
    return parsed, confident


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def whatsapp_webhook_view(request):
    """
    WhatsApp Business Platform / Cloud API Webhook:
    - GET: Hub verification challenge
    - POST: Verifies X-Hub-Signature-256 HMAC signature, stores message in WhatsApp Inbox,
      auto-links customer, parses supported order format, or routes to pending manual review.
    """
    if request.method == "GET":
        mode = request.query_params.get("hub.mode")
        token = request.query_params.get("hub.verify_token")
        challenge = request.query_params.get("hub.challenge")
        if mode == "subscribe" and token == settings.WHATSAPP_VERIFY_TOKEN:
            return HttpResponse(challenge or "", status=200)
        return Response({"error": "Verification failed"}, status=403)

    # Verify HMAC-SHA256 signature
    sig_header = request.headers.get("X-Hub-Signature-256") or ""
    expected = "sha256=" + hmac.new(settings.WHATSAPP_APP_SECRET.encode(), request.body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig_header, expected):
        return Response({"error": "Invalid WhatsApp webhook signature."}, status=403)

    # Support standard Cloud API entry payload AND simplified direct webhook test payload
    incoming = []
    entries = request.data.get("entry")
    if isinstance(entries, list):
        for entry in entries:
            for ch in entry.get("changes", []):
                val = ch.get("value", {})
                contacts = {c.get("wa_id"): c.get("profile", {}).get("name", "") for c in val.get("contacts", [])}
                for m in val.get("messages", []):
                    incoming.append({
                        "wa_id": m.get("id", ""),
                        "phone": m.get("from", ""),
                        "name": contacts.get(m.get("from", ""), ""),
                        "body": (m.get("text") or {}).get("body", ""),
                    })
    elif request.data.get("phone") and request.data.get("message"):
        incoming.append({
            "wa_id": request.data.get("wa_message_id", ""),
            "phone": request.data["phone"],
            "name": request.data.get("customer_name", ""),
            "body": request.data["message"],
        })

    created_ids = []
    for m in incoming:
        phone = m["phone"].replace(" ", "").replace("-", "")
        customer = Customer.objects.filter(phone=phone).first() or Customer.objects.filter(whatsapp=phone).first()
        parsed, confident = parse_whatsapp_order_text(m["body"])
        status_val = "manual_review" if ("order" in m["body"].lower() or parsed["items"]) else "inquiry"

        msg = WhatsAppMessage.objects.create(
            wa_message_id=m["wa_id"],
            phone=phone,
            customer_name=m["name"] or parsed.get("customer_name") or (customer.full_name if customer else "WhatsApp Contact"),
            customer=customer,
            message_body=m["body"],
            parsed_payload=parsed,
            status=status_val,
        )
        if confident:
            try:
                order = create_order_atomic({
                    "customer_name": msg.customer_name,
                    "phone": phone,
                    "whatsapp": phone,
                    "address": parsed.get("address", "WhatsApp Address"),
                    "city": parsed.get("city", "Pakistan"),
                    "items": parsed["items"],
                    "payment_method": "cod",
                    "notes": f"Auto-created from WhatsApp message #{msg.id}",
                }, source="whatsapp")
                msg.linked_order = order
                msg.status = "converted"
                msg.save(update_fields=["linked_order", "status"])
            except Exception:
                msg.status = "manual_review"
                msg.save(update_fields=["status"])
        else:
            notify("New WhatsApp Message", f"{msg.customer_name} ({phone}): {m['body'][:80]}", "whatsapp_order", "/admin/whatsapp-orders")
        created_ids.append(msg.id)

    return Response({"ok": True, "messages": created_ids}, status=201)


class WhatsAppInboxViewSet(viewsets.ModelViewSet):
    queryset = WhatsAppMessage.objects.select_related("customer", "linked_order")
    serializer_class = WhatsAppMessageSerializer
    permission_classes = [ModulePermission]
    permission_module = "whatsapp_orders"
    filterset_fields = ["status"]
    search_fields = ["customer_name", "phone", "message_body"]

    @action(detail=True, methods=["post"])
    def convert_to_order(self, request, pk=None):
        msg = self.get_object()
        if msg.linked_order:
            return Response({"error": "Message already linked to an order."}, status=400)
        payload = {
            "customer_name": request.data.get("customer_name") or msg.customer_name,
            "phone": request.data.get("phone") or msg.phone,
            "whatsapp": msg.phone,
            "address": request.data.get("address") or "Confirmed via WhatsApp",
            "city": request.data.get("city") or "Pakistan",
            "payment_method": request.data.get("payment_method") or "cod",
            "items": request.data.get("items") or msg.parsed_payload.get("items") or [],
            "notes": request.data.get("notes") or f"Converted from WhatsApp Inbox #{msg.id}",
        }
        try:
            order = create_order_atomic(payload, source="whatsapp", user=request.user)
            msg.linked_order = order
            msg.customer = order.customer
            msg.status = "converted"
            msg.save(update_fields=["linked_order", "customer", "status"])
            log_audit(request, "whatsapp_orders", "convert_to_order", "WhatsAppMessage", msg.id, {"order_no": order.order_no})
            return Response({"message": WhatsAppMessageSerializer(msg).data, "order": OrderSerializer(order).data}, status=201)
        except Exception as exc:
            return Response({"error": str(exc)}, status=400)


class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all()[:100]
    serializer_class = NotificationSerializer
    permission_classes = [ModulePermission]
    permission_module = "notifications"
    pagination_class = None

    @action(detail=True, methods=["post"])
    def mark_read(self, request, pk=None):
        n = Notification.objects.get(pk=pk)
        n.is_read = True
        n.save(update_fields=["is_read"])
        return Response({"ok": True})

    @action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        Notification.objects.filter(is_read=False).update(is_read=True)
        return Response({"ok": True})


@api_view(["GET"])
@permission_classes([ModulePermission])
def dashboard_analytics_view(request):
    valid_orders = Order.objects.exclude(status="cancelled")
    order_rev = valid_orders.aggregate(t=Sum("total_amount"))["t"] or Decimal("0.00")
    order_cost = valid_orders.aggregate(t=Sum("cost_total"))["t"] or Decimal("0.00")
    sale_rev = DirectSale.objects.aggregate(t=Sum("total_amount"))["t"] or Decimal("0.00")
    sale_cost = DirectSale.objects.aggregate(t=Sum("cost_total"))["t"] or Decimal("0.00")
    total_purchases = Purchase.objects.filter(status="posted").aggregate(t=Sum("total_amount"))["t"] or Decimal("0.00")
    op_exp_total = OperatingExpense.objects.filter(status="approved").aggregate(t=Sum("amount"))["t"] or Decimal("0.00")
    total_expenses = (Expense.objects.aggregate(t=Sum("amount"))["t"] or Decimal("0.00")) + op_exp_total

    accounts = list(FinancialAccount.objects.filter(is_active=True))
    cash_in_hand = sum((a.current_balance for a in accounts if a.account_type == "cash"), Decimal("0.00"))
    bank_balance = sum((a.current_balance for a in accounts if a.account_type == "bank"), Decimal("0.00"))
    customer_receivables = Customer.objects.aggregate(t=Sum("balance"))["t"] or Decimal("0.00")
    supplier_payables = Supplier.objects.aggregate(t=Sum("current_balance"))["t"] or Decimal("0.00")
    expense_breakdown = list(
        OperatingExpense.objects.filter(status="approved").values("category__name").annotate(amount=Sum("amount")).order_by("-amount")[:8]
    )

    total_revenue = order_rev + sale_rev
    total_cogs = order_cost + sale_cost
    gross_profit = total_revenue - total_cogs

    products = Product.objects.all()
    stock_val = sum(((Decimal(max(0, p.stock_qty)) * (p.avg_cost if p.avg_cost > 0 else p.purchase_price)) for p in products), Decimal("0.00"))
    low_stock = products.filter(stock_qty__gt=0, stock_qty__lte=F("min_stock_alert")).count()
    out_of_stock = products.filter(stock_qty__lte=0).count()

    pending_payments = (
        (valid_orders.filter(payment_status__in=["pending", "partial"]).aggregate(t=Sum(F("total_amount") - F("paid_amount")))["t"] or Decimal("0.00"))
        + (Supplier.objects.aggregate(t=Sum("current_balance"))["t"] or Decimal("0.00"))
    )

    monthly_orders = list(valid_orders.annotate(m=TruncMonth("created_at")).values("m").annotate(sales=Sum("total_amount"), cost=Sum("cost_total")).order_by("m"))
    monthly_purchases = list(Purchase.objects.filter(status="posted").annotate(m=TruncMonth("purchase_date")).values("m").annotate(purchases=Sum("total_amount")).order_by("m"))

    bestsellers = list(
        OrderItem.objects.values("product_name").annotate(qty=Sum("quantity"), revenue=Sum("line_total")).order_by("-qty")[:6]
    )
    collection_sales = list(
        OrderItem.objects.values("product__collection__name").annotate(revenue=Sum("line_total"), qty=Sum("quantity")).order_by("-revenue")[:8]
    )

    return Response({
        "kpis": {
            "total_sales_count": valid_orders.count() + DirectSale.objects.count(),
            "total_purchases": float(total_purchases),
            "total_revenue": float(total_revenue),
            "total_cogs": float(total_cogs),
            "gross_profit": float(gross_profit),
            "total_expenses": float(total_expenses),
            "net_profit": float(gross_profit - total_expenses),
            "total_products": products.count(),
            "total_stock_value": float(stock_val),
            "low_stock_products": low_stock,
            "out_of_stock_products": out_of_stock,
            "total_customers": Customer.objects.count(),
            "pending_orders": Order.objects.filter(status="pending").count(),
            "confirmed_orders": Order.objects.filter(status="confirmed").count(),
            "pending_payments": float(pending_payments),
            "unread_notifications": Notification.objects.filter(is_read=False).count(),
            "cash_in_hand": float(cash_in_hand),
            "bank_balance": float(bank_balance),
            "customer_receivables": float(customer_receivables),
            "supplier_payables": float(supplier_payables),
        },
        "charts": {
            "monthly_sales": [{"month": str(r["m"])[:7], "sales": float(r["sales"] or 0), "profit": float((r["sales"] or 0) - (r["cost"] or 0))} for r in monthly_orders],
            "monthly_purchases": [{"month": str(r["m"])[:7], "purchases": float(r["purchases"] or 0)} for r in monthly_purchases],
            "bestsellers": [{"name": r["product_name"], "qty": r["qty"], "revenue": float(r["revenue"] or 0)} for r in bestsellers],
            "collection_sales": [{"collection": r["product__collection__name"] or "Unassigned", "revenue": float(r["revenue"] or 0), "qty": r["qty"]} for r in collection_sales],
            "expense_breakdown": [{"category": r["category__name"] or "Other", "amount": float(r["amount"] or 0)} for r in expense_breakdown],
        },
        "recent_orders": OrderSerializer(Order.objects.select_related("customer").prefetch_related("items")[:8], many=True).data,
    })

dashboard_analytics_view.cls.permission_module = "dashboard"


@api_view(["GET"])
@permission_classes([ModulePermission])
def export_report_view(request):
    """Exports Sales, Purchases, Inventory, or Financial reports to Excel (.xlsx) or PDF (.pdf)."""
    rtype = request.query_params.get("type", "sales")
    fmt = (request.query_params.get("file_format") or "xlsx").lower()

    headers, rows, title = [], [], f"BinFahad Fabric's - {rtype.title()} Report"
    if rtype == "sales":
        headers = ["Ref No", "Source", "Customer", "Date", "Status", "Payment", "Total (PKR)"]
        for o in Order.objects.all()[:500]:
            rows.append([o.order_no, o.source, o.customer_name, str(o.created_at)[:10], o.status, o.payment_status, float(o.total_amount)])
        for s in DirectSale.objects.all()[:500]:
            rows.append([s.invoice_no, "direct_sale", s.customer_name, str(s.sale_date), "completed", s.payment_status, float(s.total_amount)])
    elif rtype == "purchases":
        headers = ["Purchase No", "Supplier", "Date", "Status", "Payment", "Total (PKR)", "Paid (PKR)"]
        for p in Purchase.objects.select_related("supplier").all()[:500]:
            rows.append([p.purchase_no, p.supplier.name, str(p.purchase_date), p.status, p.payment_status, float(p.total_amount), float(p.paid_amount)])
    elif rtype == "inventory":
        headers = ["SKU", "Product", "Collection", "Stock", "Reserved", "Available", "Avg Cost", "Stock Value (PKR)"]
        for p in Product.objects.select_related("collection").all():
            cost = p.avg_cost if p.avg_cost > 0 else p.purchase_price
            rows.append([p.sku, p.name, p.collection.name if p.collection else "", p.stock_qty, p.reserved_qty, p.available_qty, float(cost), float(Decimal(max(0, p.stock_qty)) * cost)])
    else:  # financial
        valid = Order.objects.exclude(status="cancelled")
        rev = (valid.aggregate(t=Sum("total_amount"))["t"] or Decimal("0")) + (DirectSale.objects.aggregate(t=Sum("total_amount"))["t"] or Decimal("0"))
        cogs = (valid.aggregate(t=Sum("cost_total"))["t"] or Decimal("0")) + (DirectSale.objects.aggregate(t=Sum("cost_total"))["t"] or Decimal("0"))
        exp = Expense.objects.aggregate(t=Sum("amount"))["t"] or Decimal("0")
        sup_due = Supplier.objects.aggregate(t=Sum("current_balance"))["t"] or Decimal("0")
        cust_due = Customer.objects.aggregate(t=Sum("balance"))["t"] or Decimal("0")
        headers = ["Metric", "Amount (PKR)"]
        rows = [
            ["Total Revenue", float(rev)],
            ["Cost of Goods Sold (COGS)", float(cogs)],
            ["Gross Profit", float(rev - cogs)],
            ["Total Expenses", float(exp)],
            ["Net Profit", float(rev - cogs - exp)],
            ["Outstanding Customer Balances", float(cust_due)],
            ["Outstanding Supplier Balances", float(sup_due)],
        ]

    if fmt == "pdf":
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet
        from reportlab.lib import colors

        buf = io.BytesIO()
        doc = SimpleDocTemplate(buf, pagesize=landscape(A4))
        styles = getSampleStyleSheet()
        elements = [Paragraph(title, styles["Title"]), Spacer(1, 12)]
        tbl = Table([headers] + [[str(c) for c in r] for r in rows[:150]])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#49111c")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#a9927d")),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
        ]))
        elements.append(tbl)
        doc.build(elements)
        resp = HttpResponse(buf.getvalue(), content_type="application/pdf")
        resp["Content-Disposition"] = f'attachment; filename="fa-fabrics-{rtype}.pdf"'
        return resp

    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = rtype.title()
    ws.append(headers)
    for r in rows:
        ws.append(r)
    buf = io.BytesIO()
    wb.save(buf)
    resp = HttpResponse(buf.getvalue(), content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    resp["Content-Disposition"] = f'attachment; filename="fa-fabrics-{rtype}.xlsx"'
    return resp

export_report_view.cls.permission_module = "reports"
