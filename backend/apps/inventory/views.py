from decimal import Decimal
import time, random
from django.db.models import F, Sum
from rest_framework import serializers, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import StockAdjustment, StockLedger, record_stock_movement
from apps.accounts.models import log_audit
from apps.accounts.permissions import ModulePermission
from apps.catalog.models import Product


class StockLedgerSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)

    class Meta:
        model = StockLedger
        fields = [
            "id", "transaction_date", "product", "product_name", "product_sku",
            "variant", "transaction_type", "reference_no", "stock_in", "stock_out",
            "balance_after", "unit_cost", "notes", "created_by_name",
        ]


class StockAdjustmentSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)

    class Meta:
        model = StockAdjustment
        fields = ["id", "reference_no", "product", "product_name", "variant", "adjustment_type", "quantity", "unit_cost", "reason", "created_by_name", "created_at"]
        read_only_fields = ["reference_no"]


class StockLedgerViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockLedger.objects.select_related("product", "created_by").all()
    serializer_class = StockLedgerSerializer
    permission_classes = [ModulePermission]
    permission_module = "stock_ledger"
    filterset_fields = ["product", "transaction_type"]
    search_fields = ["reference_no", "product__name", "product__sku", "notes"]


class StockAdjustmentViewSet(viewsets.ModelViewSet):
    queryset = StockAdjustment.objects.select_related("product", "created_by").all()
    serializer_class = StockAdjustmentSerializer
    permission_classes = [ModulePermission]
    permission_module = "inventory"
    http_method_names = ["get", "post", "head", "options"]

    def create(self, request, *args, **kwargs):
        ser = self.get_serializer(data=request.data)
        ser.is_valid(raise_exception=True)
        d = ser.validated_data
        ref = f"ADJ-{int(time.time()) % 1000000}-{random.randint(100, 999)}"
        adj_type = d["adjustment_type"]
        qty = d["quantity"]
        try:
            adj = StockAdjustment.objects.create(reference_no=ref, created_by=request.user, **d)
            record_stock_movement(
                product=d["product"],
                variant=d.get("variant"),
                tx_type="damaged" if adj_type == "damaged" else "adjustment",
                reference_no=ref,
                stock_in=qty if adj_type == "increase" else 0,
                stock_out=qty if adj_type in ("decrease", "damaged") else 0,
                unit_cost=d.get("unit_cost") or None,
                notes=d["reason"],
                actor=request.user,
            )
            log_audit(request, "inventory", "stock_adjustment", "StockAdjustment", adj.id, {"ref": ref, "type": adj_type, "qty": qty})
            return Response(self.get_serializer(adj).data, status=201)
        except ValueError as exc:
            return Response({"error": str(exc)}, status=400)


@api_view(["GET"])
@permission_classes([ModulePermission])
def inventory_summary_view(request):
    products = Product.objects.filter(is_active=True).select_related("category", "collection").prefetch_related("colors")
    items = []
    total_units = 0
    total_value = Decimal("0.00")
    low_stock = 0
    out_of_stock = 0
    for p in products:
        cost = p.avg_cost if p.avg_cost > 0 else p.purchase_price
        val = (Decimal(max(0, p.stock_qty)) * cost).quantize(Decimal("0.01"))
        total_units += max(0, p.stock_qty)
        total_value += val
        if p.available_qty <= 0:
            out_of_stock += 1
        elif p.available_qty <= p.min_stock_alert:
            low_stock += 1
        items.append({
            "id": p.id, "sku": p.sku, "name": p.name,
            "collection": p.collection.name if p.collection else "",
            "category": p.category.name if p.category else "",
            "variety": p.variety,
            "colors": [c.name for c in p.colors.all()],
            "stock_qty": p.stock_qty,
            "reserved_qty": p.reserved_qty,
            "available_qty": p.available_qty,
            "min_stock_alert": p.min_stock_alert,
            "avg_cost": float(cost),
            "stock_value": float(val),
            "status": "out_of_stock" if p.available_qty <= 0 else ("low_stock" if p.available_qty <= p.min_stock_alert else "healthy"),
        })
    return Response({
        "totals": {
            "products": len(items),
            "total_units": total_units,
            "total_stock_value": float(total_value),
            "low_stock": low_stock,
            "out_of_stock": out_of_stock,
        },
        "items": items,
    })

inventory_summary_view.cls.permission_module = "inventory"
