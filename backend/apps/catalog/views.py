from decimal import Decimal
from django.db.models import Count, F, ProtectedError, Q
from rest_framework import serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Category, Collection, Color, Product, ProductImage, ProductVariant, WishlistItem
from apps.accounts.models import Customer, log_audit
from apps.accounts.permissions import PublicReadOrModulePermission


class CollectionSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)
    resolved_image = serializers.SerializerMethodField()

    class Meta:
        model = Collection
        fields = ["id", "name", "slug", "description", "image", "image_url", "resolved_image", "is_active", "sort_order", "product_count"]

    def get_resolved_image(self, obj):
        if obj.image:
            req = self.context.get("request")
            return req.build_absolute_uri(obj.image.url) if req else obj.image.url
        return obj.image_url or ""


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)
    resolved_image = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "image_url", "resolved_image", "is_active", "sort_order", "product_count"]

    def get_resolved_image(self, obj):
        if obj.image:
            req = self.context.get("request")
            return req.build_absolute_uri(obj.image.url) if req else obj.image.url
        return obj.image_url or ""


class ColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ["id", "name", "hex_code"]


class ProductImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "url", "image_url", "alt_text", "is_primary", "sort_order"]

    def get_url(self, obj):
        if obj.image:
            req = self.context.get("request")
            return req.build_absolute_uri(obj.image.url) if req else obj.image.url
        return obj.image_url or ""


class ProductVariantSerializer(serializers.ModelSerializer):
    color_name = serializers.CharField(source="color.name", read_only=True)
    color_hex = serializers.CharField(source="color.hex_code", read_only=True)
    available_qty = serializers.IntegerField(read_only=True)

    class Meta:
        model = ProductVariant
        fields = ["id", "sku", "color", "color_name", "color_hex", "length", "purchase_price", "sale_price", "stock_qty", "reserved_qty", "available_qty", "is_active"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    collection_name = serializers.CharField(source="collection.name", read_only=True)
    collection_slug = serializers.CharField(source="collection.slug", read_only=True)
    colors = ColorSerializer(many=True, read_only=True)
    color_ids = serializers.PrimaryKeyRelatedField(many=True, queryset=Color.objects.all(), write_only=True, required=False, source="colors")
    images = ProductImageSerializer(many=True, read_only=True)
    image_urls = serializers.ListField(child=serializers.CharField(), write_only=True, required=False)
    variants = ProductVariantSerializer(many=True, read_only=True)
    effective_price = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    available_qty = serializers.IntegerField(read_only=True)
    unit_profit = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "sku", "category", "category_name", "category_slug",
            "collection", "collection_name", "collection_slug", "variety", "description",
            "composition", "quality", "length", "colors", "color_ids", "images", "image_urls", "variants",
            "purchase_price", "avg_cost", "sale_price", "discount_price", "wholesale_price",
            "effective_price", "unit_profit", "stock_qty", "reserved_qty", "available_qty",
            "min_stock_alert", "is_featured", "is_bestseller", "is_new_arrival", "is_active", "created_at",
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        req = self.context.get("request")
        user = getattr(req, "user", None)
        can_see_cost = bool(user and user.is_authenticated and (user.is_superuser or user.has_perm_code("products.view_cost")))
        if not can_see_cost:
            for k in ("purchase_price", "avg_cost", "wholesale_price", "unit_profit"):
                data.pop(k, None)
        return data

    def create(self, validated_data):
        image_urls = validated_data.pop("image_urls", [])
        colors = validated_data.pop("colors", [])
        product = Product.objects.create(**validated_data)
        if colors:
            product.colors.set(colors)
        for idx, url in enumerate(image_urls):
            if url:
                ProductImage.objects.create(product=product, image_url=url, is_primary=(idx == 0), sort_order=idx)
        return product

    def update(self, instance, validated_data):
        req = self.context.get("request")
        user = getattr(req, "user", None)
        if user and not user.is_superuser and not user.has_perm_code("products.edit_price"):
            for k in ("sale_price", "discount_price", "wholesale_price"):
                validated_data.pop(k, None)
        image_urls = validated_data.pop("image_urls", None)
        colors = validated_data.pop("colors", None)
        for k, v in validated_data.items():
            setattr(instance, k, v)
        instance.save()
        if colors is not None:
            instance.colors.set(colors)
        if image_urls is not None:
            instance.images.all().delete()
            for idx, url in enumerate(image_urls):
                if url:
                    ProductImage.objects.create(product=instance, image_url=url, is_primary=(idx == 0), sort_order=idx)
        return instance


class CollectionViewSet(viewsets.ModelViewSet):
    serializer_class = CollectionSerializer
    permission_classes = [PublicReadOrModulePermission]
    permission_module = "collections"
    pagination_class = None

    def get_queryset(self):
        qs = Collection.objects.annotate(product_count=Count("products", filter=Q(products__is_active=True)))
        if not (self.request.user.is_authenticated and self.request.user.is_staff_member):
            qs = qs.filter(is_active=True)
        return qs


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [PublicReadOrModulePermission]
    permission_module = "categories"
    pagination_class = None

    def get_queryset(self):
        qs = Category.objects.annotate(product_count=Count("products", filter=Q(products__is_active=True)))
        if not (self.request.user.is_authenticated and self.request.user.is_staff_member):
            qs = qs.filter(is_active=True)
        return qs


class ColorViewSet(viewsets.ModelViewSet):
    queryset = Color.objects.all()
    serializer_class = ColorSerializer
    permission_classes = [PublicReadOrModulePermission]
    permission_module = "products"
    pagination_class = None


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [PublicReadOrModulePermission]
    permission_module = "products"
    lookup_field = "pk"

    def get_queryset(self):
        qs = Product.objects.select_related("category", "collection").prefetch_related("colors", "images", "variants__color")
        p = self.request.query_params
        if p.get("include_inactive") != "1":
            qs = qs.filter(is_active=True)

        # Multi-select filters (comma-separated slugs or IDs)
        if p.get("collection"):
            vals = [v.strip() for v in p["collection"].split(",") if v.strip()]
            qs = qs.filter(Q(collection__slug__in=vals) | Q(collection__id__in=[int(v) for v in vals if v.isdigit()]))
        if p.get("category"):
            vals = [v.strip() for v in p["category"].split(",") if v.strip()]
            qs = qs.filter(Q(category__slug__in=vals) | Q(category__id__in=[int(v) for v in vals if v.isdigit()]))
        if p.get("availability") == "in_stock":
            qs = qs.filter(stock_qty__gt=F("reserved_qty"))
        elif p.get("availability") == "out_of_stock":
            qs = qs.filter(stock_qty__lte=F("reserved_qty"))
        if p.get("min_price"):
            qs = qs.filter(sale_price__gte=Decimal(p["min_price"]))
        if p.get("max_price"):
            qs = qs.filter(sale_price__lte=Decimal(p["max_price"]))
        if p.get("color"):
            colors = [v.strip() for v in p["color"].split(",") if v.strip()]
            qs = qs.filter(colors__name__in=colors).distinct()
        if p.get("quality"):
            quals = [v.strip() for v in p["quality"].split(",") if v.strip()]
            qs = qs.filter(quality__in=quals)
        if p.get("variety"):
            qs = qs.filter(Q(variety__icontains=p["variety"].strip()) | Q(name__icontains=p["variety"].strip()))
        if p.get("length"):
            lens = [v.strip() for v in p["length"].split(",") if v.strip()]
            qs = qs.filter(length__in=lens)
        if p.get("discounted") in ("1", "true"):
            qs = qs.filter(discount_price__isnull=False, discount_price__gt=0, discount_price__lt=F("sale_price"))
        if p.get("featured") in ("1", "true"):
            qs = qs.filter(is_featured=True)
        if p.get("bestseller") in ("1", "true"):
            qs = qs.filter(is_bestseller=True)
        if p.get("new_arrival") in ("1", "true"):
            qs = qs.filter(is_new_arrival=True)
        if p.get("search") or p.get("q"):
            q = (p.get("search") or p.get("q")).strip()
            qs = qs.filter(
                Q(name__icontains=q) | Q(sku__icontains=q) | Q(variety__icontains=q)
                | Q(quality__icontains=q) | Q(description__icontains=q)
                | Q(collection__name__icontains=q) | Q(category__name__icontains=q)
            )

        sort_map = {
            "price_asc": "sale_price",
            "price_desc": "-sale_price",
            "newest": "-created_at",
            "bestselling": "-is_bestseller",
            "featured": "-is_featured",
            "name_asc": "name",
        }
        return qs.order_by(sort_map.get(p.get("sort"), "-created_at"), "-id")

    @action(detail=False, methods=["get"], url_path=r"by-slug/(?P<slug>[^/.]+)")
    def by_slug(self, request, slug=None):
        product = self.get_queryset().filter(slug=slug).first()
        if not product:
            return Response({"error": "Not found"}, status=404)
        return Response(self.get_serializer(product).data)

    @action(detail=False, methods=["get"], permission_classes=[AllowAny])
    def facets(self, request):
        """Returns dynamic filter facets from actual database records for the All Collections sidebar."""
        active = Product.objects.filter(is_active=True)
        prices = active.values_list("sale_price", flat=True)
        return Response({
            "collections": CollectionSerializer(
                Collection.objects.filter(is_active=True).annotate(product_count=Count("products", filter=Q(products__is_active=True))),
                many=True, context={"request": request},
            ).data,
            "categories": CategorySerializer(
                Category.objects.filter(is_active=True).annotate(product_count=Count("products", filter=Q(products__is_active=True))),
                many=True, context={"request": request},
            ).data,
            "colors": ColorSerializer(Color.objects.all(), many=True).data,
            "qualities": sorted(set(q for q in active.values_list("quality", flat=True) if q)),
            "lengths": sorted(set(l for l in active.values_list("length", flat=True) if l)),
            "min_price": float(min(prices)) if prices else 0,
            "max_price": float(max(prices)) if prices else 20000,
            "in_stock_count": active.filter(stock_qty__gt=F("reserved_qty")).count(),
            "out_of_stock_count": active.filter(stock_qty__lte=F("reserved_qty")).count(),
            "discounted_count": active.filter(discount_price__isnull=False, discount_price__gt=0, discount_price__lt=F("sale_price")).count(),
        })

    def perform_create(self, serializer):
        obj = serializer.save()
        log_audit(self.request, "products", "create", "Product", obj.id, {"sku": obj.sku})

    def perform_update(self, serializer):
        obj = serializer.save()
        log_audit(self.request, "products", "update", "Product", obj.id, {"sku": obj.sku})

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            sku = instance.sku
            pid = instance.id
            instance.delete()
            log_audit(request, "products", "delete", "Product", pid, {"sku": sku})
            return Response({"ok": True, "deleted": True})
        except ProtectedError:
            # Preserve historical Stock Ledger / Order / Purchase audit integrity by archiving
            instance.is_active = False
            instance.save(update_fields=["is_active"])
            log_audit(request, "products", "archive", "Product", instance.id, {"sku": instance.sku})
            return Response({"ok": True, "archived": True})


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticated])
def wishlist_view(request):
    customer = getattr(request.user, "customer_profile", None)
    if not customer:
        customer = Customer.objects.create(
            user=request.user, full_name=request.user.full_name,
            email=request.user.email, phone=request.user.phone or f"u-{request.user.id}",
        )
    if request.method == "GET":
        prods = Product.objects.filter(wishlisted_by__customer=customer).select_related("category", "collection").prefetch_related("colors", "images")
        return Response(ProductSerializer(prods, many=True, context={"request": request}).data)
    pid = request.data.get("product_id") or request.query_params.get("product_id")
    if not pid:
        return Response({"error": "product_id required"}, status=400)
    if request.method == "POST":
        WishlistItem.objects.get_or_create(customer=customer, product_id=pid)
        return Response({"ok": True}, status=201)
    WishlistItem.objects.filter(customer=customer, product_id=pid).delete()
    return Response({"ok": True})
