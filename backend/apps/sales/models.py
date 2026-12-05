from decimal import Decimal
import time
import random
from django.db import models
from django.utils import timezone
from apps.accounts.models import Customer, User
from apps.catalog.models import Product, ProductVariant


def gen_ref(prefix):
    return f"{prefix}-{int(time.time()) % 1000000}-{random.randint(100, 999)}"

def gen_ord_ref(): return gen_ref("ORD")
def gen_inv_ref(): return gen_ref("INV")
def gen_txn_ref(): return gen_ref("TXN")
def gen_ret_ref(): return gen_ref("RET")
def gen_exp_ref(): return gen_ref("EXP")


class Order(models.Model):
    SOURCES = [
        ("website", "Website Direct"),
        ("whatsapp", "WhatsApp"),
        ("manual", "Manual Backoffice"),
        ("other", "Other Channel"),
    ]
    PAYMENT_METHODS = [
        ("cod", "Cash on Delivery"),
        ("card", "Online Card Payment"),
        ("bank_transfer", "Bank Transfer"),
        ("cash", "Cash"),
        ("other", "Other"),
    ]
    PAYMENT_STATUSES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("partial", "Partially Paid"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
    ]
    STATUSES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("processing", "Processing"),
        ("packed", "Packed"),
        ("dispatched", "Dispatched"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
        ("returned", "Returned"),
    ]

    order_no = models.CharField(max_length=60, unique=True, default=gen_ord_ref)
    source = models.CharField(max_length=20, choices=SOURCES, default="website", db_index=True)
    customer = models.ForeignKey(Customer, on_delete=models.PROTECT, related_name="orders")
    customer_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=30)
    whatsapp = models.CharField(max_length=30, blank=True, default="")
    address = models.TextField()
    city = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=20, blank=True, default="")

    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    discount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    delivery_charges = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    tax = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    paid_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    cost_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    payment_account = models.ForeignKey("accounting.FinancialAccount", null=True, blank=True, on_delete=models.SET_NULL, related_name="orders")
    payment_method = models.CharField(max_length=30, choices=PAYMENT_METHODS, default="cod")
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUSES, default="pending", db_index=True)
    status = models.CharField(max_length=20, choices=STATUSES, default="pending", db_index=True)

    # Idempotency flags to prevent duplicate stock deductions/reservations
    stock_reserved = models.BooleanField(default=False)
    stock_deducted = models.BooleanField(default=False)

    notes = models.TextField(blank=True, default="")
    internal_notes = models.TextField(blank=True, default="")
    timeline = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def add_timeline(self, event, note="", actor=None):
        entries = list(self.timeline or [])
        entries.append({
            "at": timezone.now().isoformat(),
            "event": event,
            "note": note,
            "actor": actor.full_name if actor else "System",
        })
        self.timeline = entries


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="order_items")
    variant = models.ForeignKey(ProductVariant, null=True, blank=True, on_delete=models.SET_NULL)
    product_name = models.CharField(max_length=200)
    variety = models.CharField(max_length=120, blank=True, default="")
    color_name = models.CharField(max_length=60, blank=True, default="")
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=14, decimal_places=2)
    cost_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    line_total = models.DecimalField(max_digits=14, decimal_places=2)


class DirectSale(models.Model):
    PAYMENT_METHODS = [("cash", "Cash"), ("bank_transfer", "Bank Transfer"), ("card", "Card"), ("other", "Other")]
    PAYMENT_STATUSES = [("paid", "Paid"), ("partial", "Partially Paid"), ("unpaid", "Unpaid")]

    invoice_no = models.CharField(max_length=60, unique=True, default=gen_inv_ref)
    sale_date = models.DateField(default=timezone.localdate, db_index=True)
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.SET_NULL, related_name="direct_sales")
    customer_name = models.CharField(max_length=150, default="Walk-in Customer")
    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    discount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    delivery_charges = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    tax = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    paid_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    cost_total = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    profit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    payment_account = models.ForeignKey("accounting.FinancialAccount", null=True, blank=True, on_delete=models.SET_NULL, related_name="direct_sales")
    payment_method = models.CharField(max_length=30, choices=PAYMENT_METHODS, default="cash")
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUSES, default="paid", db_index=True)
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-sale_date", "-id"]


class DirectSaleItem(models.Model):
    sale = models.ForeignKey(DirectSale, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    variant = models.ForeignKey(ProductVariant, null=True, blank=True, on_delete=models.SET_NULL)
    product_name = models.CharField(max_length=200)
    variety = models.CharField(max_length=120, blank=True, default="")
    color_name = models.CharField(max_length=60, blank=True, default="")
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=14, decimal_places=2)
    cost_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    line_total = models.DecimalField(max_digits=14, decimal_places=2)


class PaymentTransaction(models.Model):
    GATEWAYS = [
        ("cod", "Cash on Delivery"),
        ("safepay", "Safepay Pakistan"),
        ("payfast_pk", "PayFast Pakistan"),
        ("jazzcash", "JazzCash"),
        ("manual", "Manual / Shop"),
    ]
    STATUSES = [
        ("initiated", "Initiated"),
        ("pending", "Pending"),
        ("verified", "Verified / Paid"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
    ]

    reference_no = models.CharField(max_length=80, unique=True, default=gen_txn_ref)
    order = models.ForeignKey(Order, null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    sale = models.ForeignKey(DirectSale, null=True, blank=True, on_delete=models.SET_NULL, related_name="transactions")
    gateway = models.CharField(max_length=30, choices=GATEWAYS, default="cod")
    gateway_ref = models.CharField(max_length=120, blank=True, default="", db_index=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    currency = models.CharField(max_length=10, default="PKR")
    status = models.CharField(max_length=20, choices=STATUSES, default="initiated", db_index=True)
    raw_payload = models.JSONField(default=dict, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class ReturnExchange(models.Model):
    TYPES = [("return", "Customer Return"), ("exchange", "Product Exchange")]
    REASONS = [
        ("damaged", "Damaged Fabric"),
        ("incorrect", "Incorrect Product"),
        ("customer_request", "Customer Request"),
        ("other", "Other"),
    ]
    STATUSES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("completed", "Completed"),
        ("rejected", "Rejected"),
    ]
    CONDITIONS = [("resellable", "Resellable (Restock)"), ("damaged", "Damaged (Do Not Restock)")]

    reference_no = models.CharField(max_length=60, unique=True, default=gen_ret_ref)
    order = models.ForeignKey(Order, null=True, blank=True, on_delete=models.SET_NULL, related_name="returns")
    sale = models.ForeignKey(DirectSale, null=True, blank=True, on_delete=models.SET_NULL, related_name="returns")
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.SET_NULL, related_name="returns")
    return_type = models.CharField(max_length=20, choices=TYPES, default="return")
    reason = models.CharField(max_length=30, choices=REASONS, default="customer_request")
    status = models.CharField(max_length=20, choices=STATUSES, default="pending", db_index=True)
    restock_condition = models.CharField(max_length=20, choices=CONDITIONS, default="resellable")
    refund_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    stock_processed = models.BooleanField(default=False)
    items = models.JSONField(default=list, blank=True)
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Expense(models.Model):
    reference_no = models.CharField(max_length=60, unique=True, default=gen_exp_ref)
    expense_date = models.DateField(default=timezone.localdate, db_index=True)
    category = models.CharField(max_length=80, db_index=True)
    title = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_method = models.CharField(max_length=30, default="cash")
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-expense_date", "-id"]
