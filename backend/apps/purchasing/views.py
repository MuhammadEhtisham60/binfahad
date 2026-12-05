from decimal import Decimal
from django.db import transaction
from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Purchase, PurchaseItem, PurchasePayment, Supplier
from apps.accounts.models import log_audit
from apps.accounts.permissions import ModulePermission
from apps.catalog.models import Product
from apps.comms.models import notify
from apps.inventory.models import record_stock_movement
from apps.accounting.models import (
    PartyLedgerEntry, post_account_transaction, post_journal_entry, resolve_payment_account,
)


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = [
            "id", "name", "business_name", "contact_person", "phone", "whatsapp",
            "email", "address", "city", "opening_balance", "current_balance",
            "notes", "is_active", "created_at",
        ]


class PurchaseItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)

    class Meta:
        model = PurchaseItem
        fields = ["id", "product", "product_name", "product_sku", "variant", "color_name", "quantity", "unit", "purchase_rate", "line_total"]
        read_only_fields = ["line_total"]


class PurchaseSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.name", read_only=True)
    items = PurchaseItemSerializer(many=True)
    balance_due = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Purchase
        fields = [
            "id", "purchase_no", "purchase_date", "supplier", "supplier_name",
            "subtotal", "discount", "additional_charges", "total_amount", "paid_amount",
            "balance_due", "payment_method", "payment_status", "status", "notes", "items", "created_at",
        ]
        read_only_fields = ["purchase_no", "subtotal", "total_amount", "payment_status", "status"]


class PurchasePaymentSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="supplier.name", read_only=True)
    purchase_no = serializers.CharField(source="purchase.purchase_no", read_only=True)

    class Meta:
        model = PurchasePayment
        fields = ["id", "reference_no", "purchase", "purchase_no", "supplier", "supplier_name", "amount", "payment_method", "payment_date", "notes", "created_at"]
        read_only_fields = ["reference_no"]


class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    permission_classes = [ModulePermission]
    permission_module = "suppliers"
    search_fields = ["name", "business_name", "phone", "city"]

    @action(detail=True, methods=["get"])
    def ledger(self, request, pk=None):
        supplier = self.get_object()
        return Response({
            "supplier": SupplierSerializer(supplier).data,
            "purchases": PurchaseSerializer(supplier.purchases.prefetch_related("items__product").all()[:50], many=True).data,
            "payments": PurchasePaymentSerializer(supplier.payments.all()[:50], many=True).data,
        })


class PurchaseViewSet(viewsets.ModelViewSet):
    queryset = Purchase.objects.select_related("supplier", "created_by").prefetch_related("items__product")
    serializer_class = PurchaseSerializer
    permission_classes = [ModulePermission]
    permission_module = "purchases"
    filterset_fields = ["supplier", "payment_status", "status", "payment_method"]
    search_fields = ["purchase_no", "supplier__name", "notes"]
    http_method_names = ["get", "post", "head", "options"]  # Posted transactions cannot be hard-deleted

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        data = request.data
        items_data = data.get("items") or []
        if not items_data:
            return Response({"error": "At least one purchase item is required."}, status=400)
        try:
            supplier = Supplier.objects.select_for_update().get(pk=data.get("supplier"))
        except Supplier.DoesNotExist:
            return Response({"error": "Valid supplier is required."}, status=400)

        discount = Decimal(str(data.get("discount") or "0"))
        charges = Decimal(str(data.get("additional_charges") or "0"))
        payment_method = data.get("payment_method") or "cash"
        paid_amount = Decimal(str(data.get("paid_amount") or "0"))

        subtotal = Decimal("0.00")
        prepared = []
        for it in items_data:
            prod = Product.objects.get(pk=it["product"])
            qty = int(it["quantity"])
            rate = Decimal(str(it["purchase_rate"]))
            if qty <= 0 or rate < 0:
                return Response({"error": "Quantity must be positive and rate non-negative."}, status=400)
            line = (Decimal(qty) * rate).quantize(Decimal("0.01"))
            subtotal += line
            prepared.append((prod, qty, rate, line, it.get("color_name") or "", it.get("unit") or "Suit", it.get("variant")))

        total = max(Decimal("0.00"), (subtotal - discount + charges).quantize(Decimal("0.01")))
        if payment_method == "cash" and "paid_amount" not in data:
            paid_amount = total
        elif payment_method == "credit":
            paid_amount = Decimal("0.00")

        paid_amount = min(total, max(Decimal("0.00"), paid_amount))
        pay_status = "paid" if paid_amount >= total else ("partial" if paid_amount > 0 else "unpaid")
        pay_account = resolve_payment_account(data.get("payment_account"), payment_method) if paid_amount > 0 else None

        purchase = Purchase.objects.create(
            supplier=supplier,
            purchase_date=data.get("purchase_date") or None,
            subtotal=subtotal,
            discount=discount,
            additional_charges=charges,
            total_amount=total,
            paid_amount=paid_amount,
            payment_account=pay_account,
            payment_method=payment_method,
            payment_status=pay_status,
            notes=data.get("notes") or "",
            created_by=request.user,
        ) if data.get("purchase_date") else Purchase.objects.create(
            supplier=supplier,
            subtotal=subtotal,
            discount=discount,
            additional_charges=charges,
            total_amount=total,
            paid_amount=paid_amount,
            payment_account=pay_account,
            payment_method=payment_method,
            payment_status=pay_status,
            notes=data.get("notes") or "",
            created_by=request.user,
        )

        for prod, qty, rate, line, color_name, unit, variant_id in prepared:
            PurchaseItem.objects.create(
                purchase=purchase, product=prod, variant_id=variant_id,
                color_name=color_name, quantity=qty, unit=unit, purchase_rate=rate, line_total=line,
            )
            record_stock_movement(
                product=prod, tx_type="purchase", reference_no=purchase.purchase_no,
                stock_in=qty, unit_cost=rate, notes=f"Purchase from {supplier.name}", actor=request.user,
            )

        if paid_amount > 0:
            pp = PurchasePayment.objects.create(
                purchase=purchase, supplier=supplier, amount=paid_amount, payment_account=pay_account,
                payment_method=payment_method, notes=f"Initial payment for {purchase.purchase_no}", created_by=request.user,
            )
            if pay_account:
                post_account_transaction(
                    account=pay_account, tx_type="purchase_payment", direction="out", amount=paid_amount,
                    reference_type="PurchasePayment", reference_no=pp.reference_no,
                    description=f"Purchase {purchase.purchase_no} ({supplier.name})", tx_date=purchase.purchase_date, actor=request.user,
                )

        due = total - paid_amount
        if due > 0:
            supplier.current_balance = (supplier.current_balance + due).quantize(Decimal("0.01"))
            supplier.save(update_fields=["current_balance"])
            notify("Pending Supplier Payment", f"{purchase.purchase_no}: PKR {due} payable to {supplier.name}.", "supplier_payment", "/erp/purchase-payments")

        PartyLedgerEntry.objects.create(
            party_type="supplier", supplier=supplier, entry_date=purchase.purchase_date, entry_type="purchase",
            reference_no=purchase.purchase_no, debit=paid_amount, credit=total, balance_after=supplier.current_balance,
            payment_account=pay_account, notes=f"Purchase {purchase.purchase_no}", created_by=request.user,
        )
        # Double-entry: DR Inventory Asset (1200), CR Cash/Bank (1000) for paid, CR Supplier Payables (2000) for unpaid
        je_lines = [("1200", total, 0, None, f"Inventory {purchase.purchase_no}")]
        if paid_amount > 0:
            je_lines.append(("1000", 0, paid_amount, pay_account, f"Paid {purchase.purchase_no}"))
        if due > 0:
            je_lines.append(("2000", 0, due, None, f"Payable {supplier.name}"))
        post_journal_entry(
            description=f"Purchase {purchase.purchase_no} from {supplier.name}",
            reference_type="Purchase", reference_no=purchase.purchase_no, entry_date=purchase.purchase_date, actor=request.user, lines=je_lines,
        )

        log_audit(request, "purchases", "create_purchase", "Purchase", purchase.id, {"purchase_no": purchase.purchase_no, "total": str(total)})
        return Response(PurchaseSerializer(purchase).data, status=201)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def reverse(self, request, pk=None):
        purchase = self.get_object()
        if purchase.status != "posted":
            return Response({"error": f"Purchase is already {purchase.status}."}, status=400)
        new_status = request.data.get("status") if request.data.get("status") in ("cancelled", "returned") else "cancelled"
        reason = request.data.get("reason") or f"Purchase {new_status}"

        for item in purchase.items.select_related("product").all():
            record_stock_movement(
                product=item.product, tx_type="supplier_return", reference_no=f"REV-{purchase.purchase_no}",
                stock_out=item.quantity, unit_cost=item.purchase_rate, notes=reason, actor=request.user, allow_negative=True,
            )

        supplier = Supplier.objects.select_for_update().get(pk=purchase.supplier_id)
        due = purchase.total_amount - purchase.paid_amount
        if due > 0:
            supplier.current_balance = max(Decimal("0.00"), supplier.current_balance - due)
            supplier.save(update_fields=["current_balance"])

        purchase.status = new_status
        purchase.notes = f"{purchase.notes}\n[{new_status.upper()}] {reason}".strip()
        purchase.save(update_fields=["status", "notes"])
        log_audit(request, "purchases", f"reverse_{new_status}", "Purchase", purchase.id, {"purchase_no": purchase.purchase_no})
        return Response(PurchaseSerializer(purchase).data)


class PurchasePaymentViewSet(viewsets.ModelViewSet):
    queryset = PurchasePayment.objects.select_related("supplier", "purchase", "created_by")
    serializer_class = PurchasePaymentSerializer
    permission_classes = [ModulePermission]
    permission_module = "purchase_payments"
    filterset_fields = ["supplier", "purchase", "payment_method"]
    http_method_names = ["get", "post", "head", "options"]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        supplier_id = request.data.get("supplier")
        purchase_id = request.data.get("purchase")
        amount = Decimal(str(request.data.get("amount") or "0"))
        if amount <= 0:
            return Response({"error": "Payment amount must be greater than 0."}, status=400)
        supplier = Supplier.objects.select_for_update().get(pk=supplier_id)
        purchase = Purchase.objects.select_for_update().get(pk=purchase_id) if purchase_id else None

        method = request.data.get("payment_method") or "bank_transfer"
        pay_account = resolve_payment_account(request.data.get("payment_account"), method)
        pay = PurchasePayment.objects.create(
            supplier=supplier,
            purchase=purchase,
            amount=amount,
            payment_account=pay_account,
            payment_method=method,
            notes=request.data.get("notes") or "",
            created_by=request.user,
        )
        supplier.current_balance = max(Decimal("0.00"), (supplier.current_balance - amount).quantize(Decimal("0.01")))
        supplier.save(update_fields=["current_balance"])

        if pay_account:
            post_account_transaction(
                account=pay_account, tx_type="supplier_payment", direction="out", amount=amount,
                reference_type="PurchasePayment", reference_no=pay.reference_no,
                description=f"Supplier payment to {supplier.name}", tx_date=pay.payment_date, actor=request.user,
            )
        PartyLedgerEntry.objects.create(
            party_type="supplier", supplier=supplier, entry_date=pay.payment_date, entry_type="payment",
            reference_no=pay.reference_no, debit=amount, credit=Decimal("0.00"), balance_after=supplier.current_balance,
            payment_account=pay_account, notes=pay.notes or f"Payment to {supplier.name}", created_by=request.user,
        )
        post_journal_entry(
            description=f"Supplier Payment {pay.reference_no} to {supplier.name}",
            reference_type="PurchasePayment", reference_no=pay.reference_no, entry_date=pay.payment_date, actor=request.user,
            lines=[("2000", amount, 0, None, supplier.name), ("1000", 0, amount, pay_account, pay_account.name if pay_account else method)],
        )

        if purchase:
            purchase.paid_amount = (purchase.paid_amount + amount).quantize(Decimal("0.01"))
            purchase.payment_status = "paid" if purchase.paid_amount >= purchase.total_amount else "partial"
            purchase.save(update_fields=["paid_amount", "payment_status"])

        log_audit(request, "purchase_payments", "create_payment", "PurchasePayment", pay.id, {"amount": str(amount), "supplier": supplier.name})
        return Response(PurchasePaymentSerializer(pay).data, status=201)
