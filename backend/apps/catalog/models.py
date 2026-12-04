from decimal import Decimal
from django.db import models
from django.utils.text import slugify
from apps.accounts.models import Customer


class Collection(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True, default="")
    image = models.ImageField(upload_to="collections/", null=True, blank=True)
    image_url = models.CharField(max_length=500, blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    sort_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Category(models.Model):
    """Fabric types (Boski, Cotton, Khaddar, Wash & Wear, plus unlimited dynamic types)."""
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True, default="")
    image = models.ImageField(upload_to="categories/", null=True, blank=True)
    image_url = models.CharField(max_length=500, blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    sort_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "Categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Color(models.Model):
    name = models.CharField(max_length=60, unique=True)
    hex_code = models.CharField(max_length=16, default="#0a0908")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=200, db_index=True)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    sku = models.CharField(max_length=80, unique=True, db_index=True)
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="products")
    collection = models.ForeignKey(Collection, null=True, blank=True, on_delete=models.SET_NULL, related_name="products")
    variety = models.CharField(max_length=120, blank=True, default="", db_index=True)
    description = models.TextField(blank=True, default="")
    composition = models.CharField(max_length=200, blank=True, default="")
    quality = models.CharField(max_length=120, blank=True, default="", db_index=True)
    length = models.CharField(max_length=80, blank=True, default="4.5 meters", db_index=True)
    colors = models.ManyToManyField(Color, blank=True, related_name="products")

    # Pricing in PKR (always Decimal)
    purchase_price = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    avg_cost = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    sale_price = models.DecimalField(max_digits=14, decimal_places=2, db_index=True)
    discount_price = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    wholesale_price = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)

    # Stock tracking (synchronized via inventory ledger)
    stock_qty = models.IntegerField(default=0, db_index=True)
    reserved_qty = models.IntegerField(default=0)
    min_stock_alert = models.IntegerField(default=5)

    is_featured = models.BooleanField(default=False, db_index=True)
    is_bestseller = models.BooleanField(default=False, db_index=True)
    is_new_arrival = models.BooleanField(default=False, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["is_active", "sale_price"]),
            models.Index(fields=["collection", "category"]),
        ]

    @property
    def effective_price(self) -> Decimal:
        if self.discount_price and Decimal("0") < self.discount_price < self.sale_price:
            return self.discount_price
        return self.sale_price

    @property
    def available_qty(self) -> int:
        return max(0, self.stock_qty - self.reserved_qty)

    @property
    def unit_profit(self) -> Decimal:
        cost = self.avg_cost if self.avg_cost > 0 else self.purchase_price
        return self.effective_price - cost

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or "product"
            slug = base
            n = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                n += 1
                slug = f"{base}-{n}"
            self.slug = slug
        if self.avg_cost == Decimal("0.00") and self.purchase_price > Decimal("0.00"):
            self.avg_cost = self.purchase_price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.sku})"


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    sku = models.CharField(max_length=100, unique=True)
    color = models.ForeignKey(Color, null=True, blank=True, on_delete=models.SET_NULL)
    length = models.CharField(max_length=80, blank=True, default="4.5 meters")
    purchase_price = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    sale_price = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    stock_qty = models.IntegerField(default=0)
    reserved_qty = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    @property
    def available_qty(self):
        return max(0, self.stock_qty - self.reserved_qty)


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="products/", null=True, blank=True)
    image_url = models.CharField(max_length=500, blank=True, default="")
    alt_text = models.CharField(max_length=200, blank=True, default="")
    is_primary = models.BooleanField(default=False)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["-is_primary", "sort_order", "id"]


class WishlistItem(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="wishlist")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="wishlisted_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("customer", "product")
        ordering = ["-created_at"]
