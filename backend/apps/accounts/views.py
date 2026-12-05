from django.contrib.auth import authenticate
from django.db.models import Count, Sum
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AuditLog, Customer, CustomerAddress, Role, User, log_audit
from .permissions import IsStaffMember, ModulePermission
from apps.comms.models import notify


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ["id", "name", "slug", "description", "permissions", "is_system", "created_at"]


class UserSerializer(serializers.ModelSerializer):
    role_name = serializers.CharField(source="role.name", read_only=True)
    allowed_modules = serializers.SerializerMethodField()
    permissions = serializers.SerializerMethodField()
    password = serializers.CharField(write_only=True, required=False, min_length=6)

    class Meta:
        model = User
        fields = [
            "id", "email", "full_name", "phone", "whatsapp", "department", "profile_image_url",
            "role", "role_name", "custom_permissions",
            "is_staff_member", "is_superuser", "is_active", "allowed_modules", "permissions",
            "password", "last_login", "created_at",
        ]
        read_only_fields = ["is_superuser", "last_login", "created_at"]

    def get_allowed_modules(self, obj):
        return obj.allowed_modules()

    def get_permissions(self, obj):
        if obj.is_superuser:
            return ["*"]
        return list(obj.role.permissions or []) if obj.role else []

    def create(self, validated_data):
        password = validated_data.pop("password", None) or "FAStaff@2026"
        validated_data.setdefault("is_staff_member", True)
        user = User.objects.create_user(password=password, **validated_data)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for k, v in validated_data.items():
            setattr(instance, k, v)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class CustomerAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerAddress
        fields = ["id", "label", "address", "city", "postal_code", "is_default", "created_at"]


class CustomerSerializer(serializers.ModelSerializer):
    addresses = CustomerAddressSerializer(many=True, read_only=True)
    order_count = serializers.IntegerField(read_only=True, default=0)
    total_spent = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True, default=0)

    class Meta:
        model = Customer
        fields = [
            "id", "user", "full_name", "email", "phone", "whatsapp", "address", "city",
            "postal_code", "opening_balance", "balance", "notes", "addresses", "order_count", "total_spent", "created_at",
        ]


class AuditLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.full_name", read_only=True)
    actor_email = serializers.CharField(source="actor.email", read_only=True)

    class Meta:
        model = AuditLog
        fields = ["id", "actor", "actor_name", "actor_email", "module", "action", "target_type", "target_id", "details", "ip_address", "created_at"]


def _tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    user = authenticate(request, username=email, password=password)
    if not user:
        return Response({"error": "Invalid email or password."}, status=status.HTTP_401_UNAUTHORIZED)
    if not user.is_active:
        return Response({"error": "Account is deactivated."}, status=status.HTTP_403_FORBIDDEN)
    log_audit(request, "auth", "login", "User", user.id)
    customer = getattr(user, "customer_profile", None)
    return Response({
        "tokens": _tokens_for(user),
        "user": UserSerializer(user).data,
        "customer": CustomerSerializer(customer).data if customer else None,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def register_customer_view(request):
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    full_name = (request.data.get("full_name") or "").strip()
    phone = (request.data.get("phone") or "").replace(" ", "").replace("-", "")
    whatsapp = (request.data.get("whatsapp") or phone).replace(" ", "").replace("-", "")
    address = (request.data.get("address") or "").strip()
    city = (request.data.get("city") or "").strip()

    if not email or not password or len(password) < 6 or not full_name or not phone:
        return Response({"error": "Full name, email, phone, and password (6+ chars) are required."}, status=400)
    if User.objects.filter(email=email).exists():
        return Response({"error": "An account with this email already exists."}, status=400)

    user = User.objects.create_user(
        email=email, password=password, full_name=full_name, phone=phone, whatsapp=whatsapp, is_staff_member=False
    )
    customer, created = Customer.objects.get_or_create(
        phone=phone,
        defaults={"user": user, "full_name": full_name, "email": email, "whatsapp": whatsapp, "address": address, "city": city},
    )
    if not created:
        customer.user = user
        customer.full_name = full_name
        customer.email = email
        customer.whatsapp = whatsapp or customer.whatsapp
        if address:
            customer.address = address
        if city:
            customer.city = city
        customer.save()
    if address and city:
        CustomerAddress.objects.create(customer=customer, label="Default", address=address, city=city, is_default=True)

    notify("New Customer Registered", f"{full_name} ({phone}) created an account.", "customer_registered", "/admin/customers")
    return Response({
        "tokens": _tokens_for(user),
        "user": UserSerializer(user).data,
        "customer": CustomerSerializer(customer).data,
    }, status=201)


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def me_view(request):
    user = request.user
    customer = getattr(user, "customer_profile", None)
    if request.method == "PATCH":
        for f in ("full_name", "phone", "whatsapp"):
            if f in request.data:
                setattr(user, f, request.data[f])
        user.save()
        if customer:
            for f in ("full_name", "whatsapp", "address", "city", "postal_code"):
                if f in request.data:
                    setattr(customer, f, request.data[f])
            customer.save()
    return Response({
        "user": UserSerializer(user).data,
        "customer": CustomerSerializer(customer).data if customer else None,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def password_reset_request_view(request):
    email = (request.data.get("email") or "").strip().lower()
    if not email:
        return Response({"error": "Email is required."}, status=400)
    # Do not leak whether an email exists
    return Response({"message": "If an account exists for that email, password reset instructions have been queued."})


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer
    permission_classes = [ModulePermission]
    permission_module = "users"
    pagination_class = None

    def perform_create(self, serializer):
        obj = serializer.save()
        log_audit(self.request, "users", "create_role", "Role", obj.id, {"name": obj.name})

    def perform_update(self, serializer):
        obj = serializer.save()
        log_audit(self.request, "users", "update_role", "Role", obj.id, {"name": obj.name})


class StaffUserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.filter(is_staff_member=True).select_related("role").order_by("-created_at")
    serializer_class = UserSerializer
    permission_classes = [ModulePermission]
    permission_module = "users"
    search_fields = ["full_name", "email", "phone"]

    def perform_create(self, serializer):
        obj = serializer.save(is_staff_member=True)
        log_audit(self.request, "users", "create_staff", "User", obj.id, {"email": obj.email})

    def perform_update(self, serializer):
        obj = serializer.save()
        log_audit(self.request, "users", "update_staff", "User", obj.id, {"email": obj.email})

    @action(detail=True, methods=["post"])
    def reset_password(self, request, pk=None):
        user = self.get_object()
        new_pw = request.data.get("password") or ""
        if len(new_pw) < 6:
            return Response({"error": "Password must be at least 6 characters."}, status=400)
        user.set_password(new_pw)
        user.save()
        log_audit(request, "users", "reset_password", "User", user.id)
        return Response({"ok": True})


class CustomerViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerSerializer
    permission_classes = [ModulePermission]
    permission_module = "customers"
    search_fields = ["full_name", "phone", "whatsapp", "email", "city"]

    def get_queryset(self):
        return Customer.objects.prefetch_related("addresses").annotate(
            order_count=Count("orders", distinct=True),
            total_spent=Sum("orders__total_amount"),
        ).order_by("-created_at")


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related("actor").all()
    serializer_class = AuditLogSerializer
    permission_classes = [ModulePermission]
    permission_module = "users"
    filterset_fields = ["module", "action"]
    search_fields = ["target_type", "target_id", "actor__email"]


class CustomerAddressViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerAddressSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        customer = getattr(self.request.user, "customer_profile", None)
        return CustomerAddress.objects.filter(customer=customer) if customer else CustomerAddress.objects.none()

    def perform_create(self, serializer):
        customer = getattr(self.request.user, "customer_profile", None)
        if not customer:
            customer = Customer.objects.create(
                user=self.request.user, full_name=self.request.user.full_name,
                email=self.request.user.email, phone=self.request.user.phone or f"u-{self.request.user.id}",
            )
        if serializer.validated_data.get("is_default"):
            CustomerAddress.objects.filter(customer=customer).update(is_default=False)
        serializer.save(customer=customer)
