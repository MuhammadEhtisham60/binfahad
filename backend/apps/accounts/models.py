from decimal import Decimal
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


ALL_MODULES = [
    "dashboard", "users", "customers", "suppliers", "collections", "categories",
    "products", "purchases", "purchase_payments", "inventory", "stock_ledger",
    "sales", "orders", "whatsapp_orders", "payments", "returns", "expenses",
    "accounts", "profit_loss", "reports", "notifications", "settings",
]

# Granular permission keys follow "<module>.<action>" (view, create, update, delete)
# plus field-level business guards like "products.view_cost", "products.edit_price", "finance.settings"
class Role(models.Model):
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=80, unique=True)
    description = models.TextField(blank=True, default="")
    permissions = models.JSONField(default=list, blank=True)
    is_system = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_staff_member", True)
        extra.setdefault("is_superuser", True)
        extra.setdefault("is_active", True)
        return self.create_user(email, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=30, blank=True, default="")
    whatsapp = models.CharField(max_length=30, blank=True, default="")
    department = models.CharField(max_length=80, blank=True, default="")
    profile_image_url = models.CharField(max_length=500, blank=True, default="")
    role = models.ForeignKey(Role, null=True, blank=True, on_delete=models.SET_NULL, related_name="users")
    custom_permissions = models.JSONField(default=list, blank=True)
    is_staff_member = models.BooleanField(default=False, help_text="True for ERP backoffice staff")
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    def has_perm_code(self, code: str) -> bool:
        if self.is_superuser:
            return True
        if not self.is_staff_member or not self.is_active:
            return False
        perms = set((self.role.permissions or []) if self.role else []) | set(self.custom_permissions or [])
        if "*" in perms or code in perms:
            return True
        module = code.split(".")[0]
        return f"{module}.*" in perms

    def allowed_modules(self):
        if self.is_superuser:
            return ALL_MODULES
        if not self.is_staff_member:
            return []
        perms = set((self.role.permissions or []) if self.role else []) | set(self.custom_permissions or [])
        if "*" in perms:
            return ALL_MODULES
        return [m for m in ALL_MODULES if f"{m}.*" in perms or f"{m}.view" in perms]

    def __str__(self):
        return f"{self.full_name} <{self.email}>"


class Customer(models.Model):
    user = models.OneToOneField(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="customer_profile")
    full_name = models.CharField(max_length=150)
    email = models.EmailField(blank=True, default="", db_index=True)
    phone = models.CharField(max_length=30, unique=True, db_index=True)
    whatsapp = models.CharField(max_length=30, blank=True, default="")
    address = models.TextField(blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    postal_code = models.CharField(max_length=20, blank=True, default="")
    opening_balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.full_name} ({self.phone})"


class CustomerAddress(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=60, default="Home")
    address = models.TextField()
    city = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=20, blank=True, default="")
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_default", "-id"]


class AuditLog(models.Model):
    actor = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="audit_logs")
    module = models.CharField(max_length=60, db_index=True)
    action = models.CharField(max_length=60)
    target_type = models.CharField(max_length=80, blank=True, default="")
    target_id = models.CharField(max_length=64, blank=True, default="")
    details = models.JSONField(default=dict, blank=True)
    ip_address = models.CharField(max_length=64, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


def log_audit(request, module, action, target_type="", target_id="", details=None):
    actor = request.user if getattr(request, "user", None) and request.user.is_authenticated else None
    ip = ""
    if request:
        ip = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[0].strip() or request.META.get("REMOTE_ADDR", "")
    AuditLog.objects.create(
        actor=actor,
        module=module,
        action=action,
        target_type=target_type,
        target_id=str(target_id or ""),
        details=details or {},
        ip_address=ip,
    )
