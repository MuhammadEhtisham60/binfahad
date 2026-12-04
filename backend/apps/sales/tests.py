from decimal import Decimal
import hashlib
import hmac
import json
from django.conf import settings
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import Role, User
from apps.catalog.models import Product
from apps.inventory.models import StockLedger
from apps.purchasing.models import Supplier


class CompleteErpWorkflowTest(TestCase):
    def setUp(self):
        call_command("seed_erp")
        self.client = APIClient()
        # Login as Super Admin
        r = self.client.post("/api/v1/auth/login/", {"email": "admin@fafabrics.pk", "password": "FAFabrics@2026"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.token = r.data["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token}")

    def test_full_14_step_business_workflow(self):
        # 1. Create Supplier
        r = self.client.post("/api/v1/suppliers/", {"name": "Multan Royal Looms", "phone": "03009998877", "city": "Multan"}, format="json")
        self.assertEqual(r.status_code, 201)
        sup_id = r.data["id"]

        # 2. Create Product
        r = self.client.post("/api/v1/products/", {
            "name": "Test Imperial Boski", "sku": "FA-TEST-777", "variety": "Boski", "quality": "Luxury",
            "purchase_price": "4000.00", "sale_price": "6500.00", "stock_qty": 0, "min_stock_alert": 3,
        }, format="json")
        self.assertEqual(r.status_code, 201)
        prod_id = r.data["id"]

        # 3. Record Credit Purchase -> verify stock increases, WAC updated, supplier balance updated, ledger created
        r = self.client.post("/api/v1/purchases/", {
            "supplier": sup_id, "payment_method": "credit", "paid_amount": "0",
            "items": [{"product": prod_id, "quantity": 10, "purchase_rate": "4200.00"}],
        }, format="json")
        self.assertEqual(r.status_code, 201)
        pur_id = r.data["id"]
        prod = Product.objects.get(pk=prod_id)
        self.assertEqual(prod.stock_qty, 10)
        self.assertEqual(prod.avg_cost, Decimal("4200.00"))
        self.assertEqual(Supplier.objects.get(pk=sup_id).current_balance, Decimal("42000.00"))
        self.assertTrue(StockLedger.objects.filter(product=prod, transaction_type="purchase", stock_in=10).exists())

        # 4. Record Supplier Payment -> supplier balance decreases
        r = self.client.post("/api/v1/purchase-payments/", {
            "supplier": sup_id, "purchase": pur_id, "amount": "20000.00", "payment_method": "bank_transfer",
        }, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Supplier.objects.get(pk=sup_id).current_balance, Decimal("22000.00"))

        # 5. Place Website COD Order -> stock reserved, appears in backoffice
        anon = APIClient()
        r = anon.post("/api/v1/orders/", {
            "source": "website", "customer_name": "Bilal Ahmed", "phone": "03121112233", "whatsapp": "03121112233",
            "address": "House 5, Gulberg III", "city": "Lahore", "payment_method": "cod",
            "items": [{"product": prod_id, "quantity": 2, "color_name": "Champagne"}],
        }, format="json")
        self.assertEqual(r.status_code, 201)
        cod_order_id = r.data["id"]
        prod.refresh_from_db()
        self.assertEqual(prod.reserved_qty, 2)
        self.assertEqual(prod.available_qty, 8)

        # 6. Deliver COD Order -> stock deducted once, COD marked paid
        r = self.client.post(f"/api/v1/orders/{cod_order_id}/update_status/", {"status": "delivered"}, format="json")
        self.assertEqual(r.status_code, 200)
        prod.refresh_from_db()
        self.assertEqual(prod.stock_qty, 8)
        self.assertEqual(prod.reserved_qty, 0)
        self.assertEqual(r.data["payment_status"], "paid")
        # Calling delivered again must NOT double-deduct stock
        self.client.post(f"/api/v1/orders/{cod_order_id}/update_status/", {"status": "delivered"}, format="json")
        prod.refresh_from_db()
        self.assertEqual(prod.stock_qty, 8)

        # 7. Online Card Payment initiation + HMAC webhook verification
        r = anon.post("/api/v1/orders/", {
            "source": "website", "customer_name": "Usman Tariq", "phone": "03331112233",
            "address": "Street 9, F-7", "city": "Islamabad", "payment_method": "card",
            "items": [{"product": prod_id, "quantity": 1}],
        }, format="json")
        self.assertEqual(r.status_code, 201)
        card_order_no = r.data["order_no"]
        init = anon.post("/api/v1/payments/initiate/", {"order_no": card_order_no}, format="json")
        self.assertEqual(init.status_code, 200)
        txn_ref = init.data["transaction_ref"]

        # Invalid signature rejected
        bad_wh = anon.post("/api/v1/payments/webhook/safepay/", {"transaction_ref": txn_ref, "status": "verified"}, format="json")
        self.assertEqual(bad_wh.status_code, 403)

        # Valid HMAC signature verifies payment & confirms order
        body = json.dumps({"transaction_ref": txn_ref, "status": "verified"}).encode()
        sig = hmac.new(settings.PAYMENT_GATEWAY_WEBHOOK_SECRET.encode(), body, hashlib.sha256).hexdigest()
        ok_wh = anon.post("/api/v1/payments/webhook/safepay/", data=body, content_type="application/json", HTTP_X_GATEWAY_SIGNATURE=sig)
        self.assertEqual(ok_wh.status_code, 200)
        self.assertEqual(ok_wh.data["status"], "verified")

        # 8. WhatsApp Cloud API Webhook (HMAC verified) -> auto-parses & creates WhatsApp order
        wa_body = json.dumps({
            "phone": "923007778899", "customer_name": "Hamza Raza",
            "message": "New Order\nName: Hamza Raza\nAddress: Model Town Block B\nCity: Lahore\nSKU: FA-TEST-777 Qty: 1",
        }).encode()
        wa_sig = "sha256=" + hmac.new(settings.WHATSAPP_APP_SECRET.encode(), wa_body, hashlib.sha256).hexdigest()
        wa_res = anon.post("/api/v1/whatsapp/webhook/", data=wa_body, content_type="application/json", HTTP_X_HUB_SIGNATURE_256=wa_sig)
        self.assertEqual(wa_res.status_code, 201)
        inbox = self.client.get("/api/v1/whatsapp/inbox/")
        self.assertEqual(inbox.data["results"][0]["status"], "converted")

        # 9. Direct Shop Sale -> deducts stock & calculates profit
        sale = self.client.post("/api/v1/sales/", {
            "customer_name": "Walk-in VIP", "payment_method": "cash",
            "items": [{"product": prod_id, "quantity": 1, "unit_price": "6500.00"}],
        }, format="json")
        self.assertEqual(sale.status_code, 201)
        self.assertEqual(Decimal(str(sale.data["profit"])), Decimal("2300.00"))

        # 10. Damaged Return -> MUST NOT add damaged fabric back into available stock
        stock_before = Product.objects.get(pk=prod_id).stock_qty
        ret = self.client.post("/api/v1/returns/", {
            "order": cod_order_id, "return_type": "return", "reason": "damaged",
            "restock_condition": "damaged", "refund_amount": "6500.00",
            "items": [{"product": prod_id, "quantity": 1}],
        }, format="json")
        self.assertEqual(ret.status_code, 201)
        app = self.client.post(f"/api/v1/returns/{ret.data['id']}/approve/")
        self.assertEqual(app.status_code, 200)
        self.assertEqual(Product.objects.get(pk=prod_id).stock_qty, stock_before)

        # 11. RBAC Enforcement: Sales Manager cannot see purchase_price
        sm_role = Role.objects.get(slug="sales-manager")
        User.objects.create_user(email="sales@fafabrics.pk", password="Password123", full_name="Sales Staff", role=sm_role, is_staff_member=True)
        sm_client = APIClient()
        sm_tok = sm_client.post("/api/v1/auth/login/", {"email": "sales@fafabrics.pk", "password": "Password123"}, format="json").data["tokens"]["access"]
        sm_client.credentials(HTTP_AUTHORIZATION=f"Bearer {sm_tok}")
        sm_prod = sm_client.get(f"/api/v1/products/{prod_id}/")
        self.assertNotIn("purchase_price", sm_prod.data)
        self.assertEqual(sm_client.get("/api/v1/purchases/").status_code, 403)

        # 12. Dashboard Analytics & Excel/PDF Exports
        dash = self.client.get("/api/v1/reports/dashboard/")
        self.assertEqual(dash.status_code, 200)
        self.assertGreater(dash.data["kpis"]["total_revenue"], 0)
        self.assertEqual(self.client.get("/api/v1/reports/export/?type=financial&file_format=xlsx").status_code, 200)
        self.assertEqual(self.client.get("/api/v1/reports/export/?type=sales&file_format=pdf").status_code, 200)
