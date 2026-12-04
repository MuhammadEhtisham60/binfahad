from decimal import Decimal
from django.db import models, transaction
from django.utils import timezone
from apps.accounts.models import User
from apps.catalog.models import Product, ProductVariant


class StockLedger(models.Model):
    TX_TYPES = [
        ("purchase", "Purchase"),
        ("sale", "Sale"),
        ("customer_return", "Customer Return"),
        ("supplier_return", "Supplier Return"),
        ("adjustment", "Stock Adjustment"),
        ("damaged", "Damaged Stock"),
        ("opening", "Opening Stock"),
    ]
    transaction_date = models.DateTimeField(default=timezone.now, db_index=True)
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="stock_entries")
    variant = models.ForeignKey(ProductVariant, null=True, blank=True, on_delete=models.SET_NULL, related_name="stock_entries")
    transaction_type = models.CharField(max_length=32, choices=TX_TYPES, db_index=True)
    reference_no = models.CharField(max_length=80, db_index=True)
    stock_in = models.IntegerField(default=0)
    stock_out = models.IntegerField(default=0)
    balance_after = models.IntegerField(default=0)
    unit_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-transaction_date", "-id"]
        indexes = [models.Index(fields=["product", "transaction_date"])]


class StockAdjustment(models.Model):
    ADJ_TYPES = [
        ("increase", "Increase"),
        ("decrease", "Decrease"),
        ("damaged", "Damaged"),
    ]
    reference_no = models.CharField(max_length=80, unique=True)
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="adjustments")
    variant = models.ForeignKey(ProductVariant, null=True, blank=True, on_delete=models.SET_NULL)
    adjustment_type = models.CharField(max_length=20, choices=ADJ_TYPES)
    quantity = models.PositiveIntegerField()
    unit_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    reason = models.TextField()
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


@transaction.atomic
def record_stock_movement(
    *,
    product: Product,
    tx_type: str,
    reference_no: str,
    stock_in: int = 0,
    stock_out: int = 0,
    unit_cost: Decimal | None = None,
    variant: ProductVariant | None = None,
    notes: str = "",
    actor=None,
    allow_negative: bool = False,
):
    """
    Atomic stock movement + weighted average costing + permanent StockLedger entry.
    Also triggers low-stock / out-of-stock notifications automatically.
    """
    p = Product.objects.select_for_update().get(pk=product.pk)
    v = ProductVariant.objects.select_for_update().get(pk=variant.pk) if variant else None

    if stock_out > 0 and not allow_negative and p.stock_qty < stock_out:
        raise ValueError(f"Insufficient stock for {p.name}: available {p.stock_qty}, requested {stock_out}")

    old_qty = p.stock_qty
    old_cost = p.avg_cost if p.avg_cost > 0 else p.purchase_price
    cost = Decimal(unit_cost) if unit_cost is not None else old_cost

    # Weighted average costing on stock-in (purchases / opening / positive adjustments)
    if stock_in > 0 and cost > 0:
        total_val = (Decimal(max(0, old_qty)) * old_cost) + (Decimal(stock_in) * cost)
        new_qty = max(0, old_qty) + stock_in
        if new_qty > 0:
            p.avg_cost = (total_val / Decimal(new_qty)).quantize(Decimal("0.01"))
        if tx_type == "purchase":
            p.purchase_price = cost

    p.stock_qty = old_qty + stock_in - stock_out
    p.save(update_fields=["stock_qty", "avg_cost", "purchase_price", "updated_at"])

    if v:
        v.stock_qty = max(0, v.stock_qty + stock_in - stock_out)
        v.save(update_fields=["stock_qty"])

    entry = StockLedger.objects.create(
        product=p,
        variant=v,
        transaction_type=tx_type,
        reference_no=reference_no,
        stock_in=stock_in,
        stock_out=stock_out,
        balance_after=p.stock_qty,
        unit_cost=cost,
        notes=notes,
        created_by=actor,
    )

    # Trigger low-stock / out-of-stock notification
    if stock_out > 0 and p.stock_qty <= p.min_stock_alert:
        from apps.comms.models import notify
        if p.stock_qty <= 0:
            notify("Out of Stock Alert", f"{p.name} ({p.sku}) is now out of stock.", "out_of_stock", "/admin/inventory")
        else:
            notify("Low Stock Alert", f"{p.name} ({p.sku}) has only {p.stock_qty} left (min: {p.min_stock_alert}).", "low_stock", "/admin/inventory")

    return entry
