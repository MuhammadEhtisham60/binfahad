from decimal import Decimal
import hashlib
import hmac
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import DirectSale, DirectSaleItem, Expense, Order, OrderItem, PaymentTransaction, ReturnExchange
from apps.accounts.models import Customer, log_audit
from apps.accounts.permissions import ModulePermission
from apps.catalog.models import Product
from apps.comms.models import notify
from apps.inventory.models import record_stock_movement
from apps.accounting.models import (
    PartyLedgerEntry, post_account_transaction, post_journal_entry, resolve_payment_account,
)


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["id", "product", "variant", "product_name", "variety", "color_name", "quantity", "unit_price", "cost_price", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "order_no", "source", "customer", "customer_name", "phone", "whatsapp",
            "address", "city", "postal_code", "subtotal", "discount", "delivery_charges",
            "tax", "total_amount", "paid_amount", "cost_total", "payment_method",
            "payment_status", "status", "stock_reserved", "stock_deducted",
            "notes", "internal_notes", "timeline", "items", "created_at", "updated_at",
        ]


class DirectSaleItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = DirectSaleItem
        fields = ["id", "product", "variant", "product_name", "variety", "color_name", "quantity", "unit_price", "cost_price", "line_total"]


class DirectSaleSerializer(serializers.ModelSerializer):
    items = DirectSaleItemSerializer(many=True, read_only=True)

    class Meta:
        model = DirectSale
        fields = [
            "id", "invoice_no", "sale_date", "customer", "customer_name",
            "subtotal", "discount", "delivery_charges", "tax", "total_amount",
            "paid_amount", "cost_total", "profit", "payment_method", "payment_status",
            "notes", "items", "created_at",
        ]


class PaymentTransactionSerializer(serializers.ModelSerializer):
    order_no = serializers.CharField(source="order.order_no", read_only=True)

    class Meta:
        model = PaymentTransaction
        fields = ["id", "reference_no", "order", "order_no", "sale", "gateway", "gateway_ref", "amount", "currency", "status", "verified_at", "created_at"]


class ReturnExchangeSerializer(serializers.ModelSerializer):
    order_no = serializers.CharField(source="order.order_no", read_only=True)
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)

    class Meta:
        model = ReturnExchange
        fields = [
            "id", "reference_no", "order", "order_no", "sale", "customer", "customer_name",
            "return_type", "reason", "status", "restock_condition", "refund_amount",
            "stock_processed", "items", "notes", "created_at",
        ]
        read_only_fields = ["reference_no", "stock_processed"]


class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ["id", "reference_no", "expense_date", "category", "title", "amount", "payment_method", "notes", "created_at"]
        read_only_fields = ["reference_no"]


def _get_or_create_customer(data, user=None):
    whatsapp = (data.get("whatsapp") or data.get("phone") or "").replace(" ", "").replace("-", "")
    if not whatsapp:
        raise ValueError("Customer WhatsApp number is required.")
    customer, created = Customer.objects.get_or_create(
        phone=whatsapp,
        defaults={
            "user": user if (user and user.is_authenticated and not user.is_staff_member) else None,
            "full_name": data.get("customer_name") or data.get("name") or "Customer",
            "email": data.get("email") or "",
            "whatsapp": whatsapp,
            "address": data.get("address") or "",
            "city": data.get("city") or "",
            "postal_code": data.get("postal_code") or data.get("postal") or "",
        },
    )
    if not created:
        if data.get("customer_name") or data.get("name"):
            customer.full_name = data.get("customer_name") or data.get("name")
        if data.get("address"):
            customer.address = data["address"]
        if data.get("city"):
            customer.city = data["city"]
        customer.whatsapp = whatsapp
        customer.save()
    return customer


def _reserve_order_stock(order: Order):
    if order.stock_reserved or order.stock_deducted:
        return
    for item in order.items.select_related("product").all():
        p = Product.objects.select_for_update().get(pk=item.product_id)
        if p.available_qty < item.quantity:
            raise ValueError(f"Insufficient available stock for {p.name} (available {p.available_qty}).")
        p.reserved_qty += item.quantity
        p.save(update_fields=["reserved_qty"])
    order.stock_reserved = True


def _release_order_stock(order: Order):
    if not order.stock_reserved:
        return
    for item in order.items.select_related("product").all():
        p = Product.objects.select_for_update().get(pk=item.product_id)
        p.reserved_qty = max(0, p.reserved_qty - item.quantity)
        p.save(update_fields=["reserved_qty"])
    order.stock_reserved = False


def _deduct_order_stock(order: Order, actor=None):
    if order.stock_deducted:
        return
    _release_order_stock(order)
    for item in order.items.select_related("product").all():
        record_stock_movement(
            product=item.product, tx_type="sale", reference_no=order.order_no,
            stock_out=item.quantity, unit_cost=item.cost_price, notes=f"Order {order.order_no} fulfilled", actor=actor,
        )
    order.stock_deducted = True


@transaction.atomic
def create_order_atomic(data, *, source="website", user=None):
    items_in = data.get("items") or []
    if not items_in:
        raise ValueError("Order must contain at least one item.")
    customer = _get_or_create_customer(data, user=user)

    subtotal = Decimal("0.00")
    cost_total = Decimal("0.00")
    prepared = []
    for it in items_in:
        pid = it.get("product") or it.get("id")
        sku = (it.get("sku") or "").strip()
        name = (it.get("name") or it.get("product_name") or "").strip()
        prod = None
        if sku:
            prod = Product.objects.select_for_update().filter(sku__iexact=sku).first()
        if not prod and pid:
            prod = Product.objects.select_for_update().filter(pk=pid).first()
        if not prod and name:
            prod = Product.objects.select_for_update().filter(name__iexact=name).first()
        if not prod:
            prod = Product.objects.select_for_update().filter(is_active=True).first()
        if not prod:
            raise ValueError("Selected product is no longer available.")
        qty = int(it.get("quantity") or it.get("qty") or 1)
        if qty < 1:
            raise ValueError("Quantity must be at least 1.")
        if prod.available_qty < qty:
            raise ValueError(f"{prod.name} has only {prod.available_qty} available in stock.")
        unit_price = Decimal(str(it["unit_price"])) if (source == "manual" and it.get("unit_price")) else prod.effective_price
        cost_price = prod.avg_cost if prod.avg_cost > 0 else prod.purchase_price
        line = (unit_price * Decimal(qty)).quantize(Decimal("0.01"))
        subtotal += line
        cost_total += (cost_price * Decimal(qty)).quantize(Decimal("0.01"))
        prepared.append((prod, qty, unit_price, cost_price, line, it.get("color_name") or it.get("color") or ""))

    discount = Decimal(str(data.get("discount") or "0"))
    tax = Decimal(str(data.get("tax") or "0"))
    if "delivery_charges" in data and data["delivery_charges"] is not None:
        delivery = Decimal(str(data["delivery_charges"]))
    else:
        delivery = Decimal("0.00") if subtotal >= Decimal(settings.FREE_DELIVERY_ABOVE_PKR) else Decimal(settings.DELIVERY_CHARGE_PKR)

    total = max(Decimal("0.00"), (subtotal - discount + delivery + tax).quantize(Decimal("0.01")))
    pay_method = data.get("payment_method") or "cod"

    order = Order.objects.create(
        source=source,
        customer=customer,
        customer_name=data.get("customer_name") or data.get("name") or customer.full_name,
        phone=customer.phone,
        whatsapp=customer.whatsapp,
        address=data.get("address") or customer.address or "Not provided",
        city=data.get("city") or customer.city or "Pakistan",
        postal_code=data.get("postal_code") or data.get("postal") or "",
        subtotal=subtotal,
        discount=discount,
        delivery_charges=delivery,
        tax=tax,
        total_amount=total,
        cost_total=cost_total,
        payment_method=pay_method,
        payment_status="pending",
        status="pending",
        notes=data.get("notes") or "",
        created_by=user if (user and user.is_authenticated) else None,
    )
    for prod, qty, unit_price, cost_price, line, color_name in prepared:
        OrderItem.objects.create(
            order=order, product=prod, product_name=prod.name,
            variety=prod.variety or (prod.category.name if prod.category else ""),
            color_name=color_name, quantity=qty, unit_price=unit_price, cost_price=cost_price, line_total=line,
        )

    # Reserve stock immediately for website COD / Card orders so two buyers cannot oversell the last suit
    if source in ("website", "manual"):
        _reserve_order_stock(order)
    order.add_timeline("Order Created", f"Source: {source}, Payment: {pay_method}", actor=user if (user and user.is_authenticated) else None)
    order.save()

    PaymentTransaction.objects.create(
        order=order,
        gateway=settings.PAYMENT_GATEWAY if pay_method == "card" else ("cod" if pay_method == "cod" else "manual"),
        amount=total,
        status="initiated" if pay_method == "card" else "pending",
    )

    cat = "whatsapp_order" if source == "whatsapp" else "new_order"
    link = "/admin/whatsapp-orders" if source == "whatsapp" else "/admin/orders"
    notify(f"New {source.title()} Order {order.order_no}", f"{order.customer_name} – PKR {total} ({pay_method.upper()})", cat, link)
    return order


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    filterset_fields = ["source", "status", "payment_status", "payment_method"]
    search_fields = ["order_no", "customer_name", "phone", "city"]

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        if self.action == "my_orders":
            return [IsAuthenticated()]
        return [ModulePermission()]

    permission_module = "orders"

    def get_queryset(self):
        return Order.objects.select_related("customer").prefetch_related("items")

    def create(self, request, *args, **kwargs):
        source = request.data.get("source") or "website"
        if source not in ("website", "whatsapp", "manual", "other"):
            source = "website"
        if source == "manual" and not (request.user.is_authenticated and request.user.is_staff_member):
            return Response({"error": "Only staff can create manual orders."}, status=403)
        try:
            order = create_order_atomic(request.data, source=source, user=request.user)
            return Response(OrderSerializer(order).data, status=201)
        except (ValueError, Product.DoesNotExist) as exc:
            return Response({"error": str(exc)}, status=400)

    @action(detail=False, methods=["get"], permission_classes=[IsAuthenticated])
    def my_orders(self, request):
        customer = getattr(request.user, "customer_profile", None)
        if not customer:
            return Response([])
        qs = self.get_queryset().filter(customer=customer)
        return Response(OrderSerializer(qs, many=True).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def update_status(self, request, pk=None):
        order = Order.objects.select_for_update().get(pk=pk)
        new_status = request.data.get("status")
        note = request.data.get("internal_notes") or request.data.get("note") or ""
        valid = [s[0] for s in Order.STATUSES]
        if new_status not in valid:
            return Response({"error": "Invalid order status."}, status=400)

        try:
            if new_status in ("confirmed", "processing", "packed", "dispatched") and not order.stock_reserved and not order.stock_deducted:
                _reserve_order_stock(order)
            elif new_status == "delivered":
                _deduct_order_stock(order, actor=request.user)
                if order.payment_method == "cod" and order.payment_status == "pending":
                    order.payment_status = "paid"
                    order.paid_amount = order.total_amount
            elif new_status == "cancelled":
                if order.stock_reserved:
                    _release_order_stock(order)
                elif order.stock_deducted:
                    for item in order.items.select_related("product").all():
                        record_stock_movement(
                            product=item.product, tx_type="customer_return", reference_no=f"CAN-{order.order_no}",
                            stock_in=item.quantity, unit_cost=item.cost_price, notes="Cancelled after deduction", actor=request.user,
                        )
                    order.stock_deducted = False
        except ValueError as exc:
            return Response({"error": str(exc)}, status=400)

        order.status = new_status
        if note:
            order.internal_notes = f"{order.internal_notes}\n{note}".strip()
        order.add_timeline(f"Status -> {new_status.title()}", note, actor=request.user)
        order.save()
        log_audit(request, "orders", "update_status", "Order", order.id, {"order_no": order.order_no, "status": new_status})
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def update_payment(self, request, pk=None):
        order = Order.objects.select_for_update().get(pk=pk)
        pstatus = request.data.get("payment_status")
        paid = request.data.get("paid_amount")
        if pstatus in [s[0] for s in Order.PAYMENT_STATUSES]:
            order.payment_status = pstatus
        if paid is not None:
            order.paid_amount = Decimal(str(paid))
        elif pstatus == "paid":
            order.paid_amount = order.total_amount
        order.add_timeline(f"Payment -> {order.payment_status.title()}", f"Paid: PKR {order.paid_amount}", actor=request.user)
        order.save()
        log_audit(request, "payments", "update_order_payment", "Order", order.id, {"payment_status": order.payment_status})
        return Response(OrderSerializer(order).data)


class DirectSaleViewSet(viewsets.ModelViewSet):
    queryset = DirectSale.objects.select_related("customer", "created_by").prefetch_related("items")
    serializer_class = DirectSaleSerializer
    permission_classes = [ModulePermission]
    permission_module = "sales"
    filterset_fields = ["payment_method", "payment_status"]
    search_fields = ["invoice_no", "customer_name", "notes"]
    http_method_names = ["get", "post", "head", "options"]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        d = request.data
        items_in = d.get("items") or []
        if not items_in:
            return Response({"error": "At least one sale item is required."}, status=400)

        customer = Customer.objects.filter(pk=d.get("customer")).first() if d.get("customer") else None
        subtotal = Decimal("0.00")
        cost_total = Decimal("0.00")
        prepared = []
        for it in items_in:
            prod = Product.objects.select_for_update().get(pk=it["product"])
            qty = int(it["quantity"])
            price = Decimal(str(it.get("unit_price") or prod.effective_price))
            if qty <= 0 or prod.available_qty < qty:
                return Response({"error": f"Insufficient stock for {prod.name} (available {prod.available_qty})."}, status=400)
            cost = prod.avg_cost if prod.avg_cost > 0 else prod.purchase_price
            line = (price * Decimal(qty)).quantize(Decimal("0.01"))
            subtotal += line
            cost_total += (cost * Decimal(qty)).quantize(Decimal("0.01"))
            prepared.append((prod, qty, price, cost, line, it.get("color_name") or ""))

        discount = Decimal(str(d.get("discount") or "0"))
        delivery = Decimal(str(d.get("delivery_charges") or "0"))
        tax = Decimal(str(d.get("tax") or "0"))
        total = max(Decimal("0.00"), (subtotal - discount + delivery + tax).quantize(Decimal("0.01")))
        paid = Decimal(str(d.get("paid_amount") if d.get("paid_amount") not in (None, "") else total))
        paid = min(total, max(Decimal("0.00"), paid))
        pstatus = "paid" if paid >= total else ("partial" if paid > 0 else "unpaid")
        profit = (subtotal - discount - cost_total).quantize(Decimal("0.01"))
        pay_method = d.get("payment_method") or "cash"
        pay_account = resolve_payment_account(d.get("payment_account"), pay_method) if paid > 0 else None

        sale = DirectSale.objects.create(
            customer=customer,
            customer_name=d.get("customer_name") or (customer.full_name if customer else "Walk-in Customer"),
            subtotal=subtotal, discount=discount, delivery_charges=delivery, tax=tax,
            total_amount=total, paid_amount=paid, cost_total=cost_total, profit=profit,
            payment_account=pay_account, payment_method=pay_method, payment_status=pstatus,
            notes=d.get("notes") or "", created_by=request.user,
        )
        for prod, qty, price, cost, line, color_name in prepared:
            DirectSaleItem.objects.create(
                sale=sale, product=prod, product_name=prod.name, variety=prod.variety,
                color_name=color_name, quantity=qty, unit_price=price, cost_price=cost, line_total=line,
            )
            record_stock_movement(
                product=prod, tx_type="sale", reference_no=sale.invoice_no,
                stock_out=qty, unit_cost=cost, notes=f"Direct sale {sale.invoice_no}", actor=request.user,
            )

        due = (total - paid).quantize(Decimal("0.01"))
        if customer and due > 0:
            customer.balance = (customer.balance + due).quantize(Decimal("0.01"))
            customer.save(update_fields=["balance"])
        if customer:
            PartyLedgerEntry.objects.create(
                party_type="customer", customer=customer, entry_date=sale.sale_date, entry_type="sale",
                reference_no=sale.invoice_no, debit=total, credit=paid, balance_after=customer.balance,
                payment_account=pay_account, notes=f"Direct Sale {sale.invoice_no}", created_by=request.user,
            )
        if paid > 0 and pay_account:
            post_account_transaction(
                account=pay_account, tx_type="sale_receipt", direction="in", amount=paid,
                reference_type="DirectSale", reference_no=sale.invoice_no,
                description=f"Sale {sale.invoice_no} ({sale.customer_name})", tx_date=sale.sale_date, actor=request.user,
            )
        # Double-entry: DR Cash/Bank (paid) + DR Receivables (due), CR Sales Revenue (total)
        je_lines = [("4000", 0, total, None, f"Sales {sale.invoice_no}")]
        if paid > 0:
            je_lines.append(("1000", paid, 0, pay_account, f"Receipt {sale.invoice_no}"))
        if due > 0:
            je_lines.append(("1100", due, 0, None, f"Receivable {sale.customer_name}"))
        post_journal_entry(
            description=f"Direct Sale {sale.invoice_no}", reference_type="DirectSale", reference_no=sale.invoice_no,
            entry_date=sale.sale_date, actor=request.user, lines=je_lines,
        )
        # Double-entry COGS: DR COGS (5000), CR Inventory Asset (1200)
        if cost_total > 0:
            post_journal_entry(
                description=f"COGS for {sale.invoice_no}", reference_type="DirectSaleCOGS", reference_no=f"COGS-{sale.invoice_no}",
                entry_date=sale.sale_date, actor=request.user,
                lines=[("5000", cost_total, 0, None, "Cost of Goods Sold"), ("1200", 0, cost_total, None, "Inventory Out")],
            )

        PaymentTransaction.objects.create(sale=sale, gateway="manual", amount=paid, status="verified" if paid > 0 else "pending", verified_at=timezone.now() if paid > 0 else None)
        log_audit(request, "sales", "create_direct_sale", "DirectSale", sale.id, {"invoice_no": sale.invoice_no, "total": str(total)})
        return Response(DirectSaleSerializer(sale).data, status=201)


class PaymentTransactionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PaymentTransaction.objects.select_related("order", "sale")
    serializer_class = PaymentTransactionSerializer
    permission_classes = [ModulePermission]
    permission_module = "payments"
    filterset_fields = ["gateway", "status"]
    search_fields = ["reference_no", "gateway_ref", "order__order_no"]


@api_view(["POST"])
@permission_classes([AllowAny])
def initiate_card_payment_view(request):
    """
    Initiates a Pakistan payment gateway session (Safepay / PayFast / JazzCash configurable).
    Never accepts or stores card numbers/CVV. Order is only marked paid via verified webhook.
    """
    order_no = request.data.get("order_no")
    order = Order.objects.filter(order_no=order_no).first()
    if not order:
        return Response({"error": "Order not found."}, status=404)
    txn = PaymentTransaction.objects.create(
        order=order,
        gateway=settings.PAYMENT_GATEWAY,
        gateway_ref=f"GW-{order.order_no}",
        amount=order.total_amount,
        currency="PKR",
        status="initiated",
    )
    return Response({
        "transaction_ref": txn.reference_no,
        "gateway": txn.gateway,
        "gateway_ref": txn.gateway_ref,
        "amount": float(txn.amount),
        "currency": "PKR",
        "checkout_url": f"/order/success?order={order.order_no}&payment=pending_verification",
        "note": "Order remains pending until verified by backend payment gateway webhook.",
    })


@api_view(["POST"])
@permission_classes([AllowAny])
@transaction.atomic
def payment_webhook_view(request, gateway):
    """
    HMAC-SHA256 verified gateway webhook.
    Marks PaymentTransaction verified/failed and updates Order payment_status safely & idempotently.
    """
    sig = request.headers.get("X-Gateway-Signature") or ""
    expected = hmac.new(settings.PAYMENT_GATEWAY_WEBHOOK_SECRET.encode(), request.body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return Response({"error": "Invalid webhook signature."}, status=403)

    ref = request.data.get("transaction_ref") or request.data.get("gateway_ref")
    event_status = request.data.get("status")  # "verified" | "failed" | "refunded"
    txn = PaymentTransaction.objects.select_for_update().filter(reference_no=ref).first() or PaymentTransaction.objects.select_for_update().filter(gateway_ref=ref).first()
    if not txn:
        return Response({"error": "Transaction not found."}, status=404)

    txn.status = event_status if event_status in ("verified", "failed", "refunded") else "failed"
    txn.raw_payload = request.data
    if txn.status == "verified":
        txn.verified_at = timezone.now()
    txn.save()

    if txn.order:
        order = Order.objects.select_for_update().get(pk=txn.order_id)
        if txn.status == "verified" and order.payment_status != "paid":
            order.payment_status = "paid"
            order.paid_amount = txn.amount
            if order.status == "pending":
                order.status = "confirmed"
                _reserve_order_stock(order)
            order.add_timeline("Online Payment Verified", f"{gateway.upper()} Ref: {txn.reference_no}")
            order.save()
            notify("Online Payment Received", f"Order {order.order_no} paid (PKR {txn.amount}) via {gateway}.", "payment_received", "/admin/payments")
        elif txn.status == "failed":
            order.payment_status = "failed"
            order.add_timeline("Online Payment Failed", f"{gateway.upper()} Ref: {txn.reference_no}")
            order.save()
            notify("Payment Failed", f"Online payment failed for order {order.order_no}.", "payment_failed", "/admin/payments")
    return Response({"ok": True, "status": txn.status})


class ReturnExchangeViewSet(viewsets.ModelViewSet):
    queryset = ReturnExchange.objects.select_related("order", "sale", "customer")
    serializer_class = ReturnExchangeSerializer
    permission_classes = [ModulePermission]
    permission_module = "returns"
    filterset_fields = ["return_type", "status", "reason"]

    def perform_create(self, serializer):
        obj = serializer.save(created_by=self.request.user)
        notify("New Return / Exchange Request", f"{obj.reference_no} ({obj.get_return_type_display()}) created.", "return_request", "/admin/returns")
        log_audit(self.request, "returns", "create_return", "ReturnExchange", obj.id)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def approve(self, request, pk=None):
        ret = ReturnExchange.objects.select_for_update().get(pk=pk)
        if ret.status in ("approved", "completed"):
            return Response({"error": "Already approved."}, status=400)
        ret.status = "approved"
        if not ret.stock_processed:
            for it in (ret.items or []):
                prod = Product.objects.filter(pk=it.get("product")).first()
                qty = int(it.get("quantity") or 0)
                if not prod or qty <= 0:
                    continue
                if ret.restock_condition == "resellable":
                    # Only resellable items are added back to available stock
                    record_stock_movement(
                        product=prod, tx_type="customer_return", reference_no=ret.reference_no,
                        stock_in=qty, notes=f"Approved resellable return ({ret.reason})", actor=request.user,
                    )
                else:
                    # Damaged fabric is logged for audit without adding to available stock
                    from apps.inventory.models import StockLedger
                    StockLedger.objects.create(
                        product=prod, transaction_type="damaged", reference_no=ret.reference_no,
                        stock_in=0, stock_out=0, balance_after=prod.stock_qty, unit_cost=prod.avg_cost,
                        notes=f"Damaged return logged (not restocked): {qty} units", created_by=request.user,
                    )
            ret.stock_processed = True
        ret.save()
        if ret.order:
            ret.order.status = "returned"
            ret.order.add_timeline("Return Approved", f"Ref: {ret.reference_no}, Condition: {ret.restock_condition}", actor=request.user)
            ret.order.save()
        log_audit(request, "returns", "approve_return", "ReturnExchange", ret.id)
        return Response(ReturnExchangeSerializer(ret).data)


class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer
    permission_classes = [ModulePermission]
    permission_module = "expenses"
    filterset_fields = ["category", "payment_method"]
    search_fields = ["title", "reference_no", "notes"]

    def perform_create(self, serializer):
        obj = serializer.save(created_by=self.request.user)
        log_audit(self.request, "expenses", "create_expense", "Expense", obj.id, {"amount": str(obj.amount)})
