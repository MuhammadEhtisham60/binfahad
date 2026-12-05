from decimal import Decimal
import time
import random
from django.db import models
from django.utils import timezone
from apps.accounts.models import User
from apps.catalog.models import Product, ProductVariant


def gen_ref(prefix):
    return f"{prefix}-{int(time.time()) % 1000000}-{random.randint(100, 999)}"

def gen_pur_ref():
    return gen_ref("PUR")

def gen_ppay_ref():
    return gen_ref("PPAY")


class Supplier(models.Model):
    name = models.CharField(max_length=150)
    business_name = models.CharField(max_length=180, blank=True, default="")
    contact_person = models.CharField(max_length=120, blank=True, default="")
    phone = models.CharField(max_length=30, db_index=True)
    whatsapp = models.CharField(max_length=30, blank=True, default="")
    email = models.EmailField(blank=True, default="")
    address = models.TextField(blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    opening_balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    current_balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    notes = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if self._state.adding and self.current_balance == Decimal("0.00") and self.opening_balance != Decimal("0.00"):
            self.current_balance = self.opening_balance
        super().save(*args, **kwargs)

    def __str__(self):
        return self.business_name or self.name


class Purchase(models.Model):
    PAYMENT_METHODS = [
        ("cash", "Cash Purchase"),
        ("bank_transfer", "Bank Transfer"),
        ("online", "Online Payment"),
        ("credit", "Credit Purchase / Pay Later"),
        ("partial", "Partial Payment"),
    ]
    PAYMENT_STATUSES = [
        ("paid", "Paid"),
        ("partial", "Partially Paid"),
        ("unpaid", "Unpaid"),
    ]
    STATUSES = [
        ("posted", "Posted"),
        ("cancelled", "Cancelled"),
        ("returned", "Returned"),
    ]

    purchase_no = models.CharField(max_length=60, unique=True, default=gen_pur_ref)
    purchase_date = models.DateField(default=timezone.localdate, db_index=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name="purchases")
    subtotal = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    discount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    additional_charges = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    paid_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    payment_account = models.ForeignKey("accounting.FinancialAccount", null=True, blank=True, on_delete=models.SET_NULL, related_name="purchases")
    payment_method = models.CharField(max_length=30, choices=PAYMENT_METHODS, default="cash")
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUSES, default="unpaid", db_index=True)
    status = models.CharField(max_length=20, choices=STATUSES, default="posted", db_index=True)
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-purchase_date", "-id"]

    @property
    def balance_due(self):
        return max(Decimal("0.00"), self.total_amount - self.paid_amount)


class PurchaseItem(models.Model):
    purchase = models.ForeignKey(Purchase, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="purchase_items")
    variant = models.ForeignKey(ProductVariant, null=True, blank=True, on_delete=models.SET_NULL)
    color_name = models.CharField(max_length=60, blank=True, default="")
    quantity = models.PositiveIntegerField()
    unit = models.CharField(max_length=40, default="Suit")
    purchase_rate = models.DecimalField(max_digits=14, decimal_places=2)
    line_total = models.DecimalField(max_digits=14, decimal_places=2)


class PurchasePayment(models.Model):
    reference_no = models.CharField(max_length=60, unique=True, default=gen_ppay_ref)
    purchase = models.ForeignKey(Purchase, null=True, blank=True, on_delete=models.SET_NULL, related_name="payments")
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name="payments")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_account = models.ForeignKey("accounting.FinancialAccount", null=True, blank=True, on_delete=models.SET_NULL, related_name="purchase_payments")
    payment_method = models.CharField(max_length=30, default="bank_transfer")
    payment_date = models.DateField(default=timezone.localdate, db_index=True)
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-payment_date", "-id"]
