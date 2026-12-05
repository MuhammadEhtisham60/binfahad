from decimal import Decimal
from django.core.management import call_command
from django.db.models import Sum
from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import Customer
from apps.accounting.models import ExpenseCategory, FinancialAccount, JournalEntry
from apps.catalog.models import Product
from apps.purchasing.models import Supplier


class AccountingIntegrityTest(TestCase):
    def setUp(self):
        call_command("seed_erp")
        self.client = APIClient()
        tok = self.client.post("/api/v1/auth/login/", {"email": "admin@fafabrics.pk", "password": "FAFabrics@2026"}, format="json").data["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")

    def test_exact_section_10_accounting_workflow(self):
        # 1. Opening Balances: Cash = Rs. 100,000, Bank = Rs. 200,000
        cash = self.client.post("/api/v1/accounting/accounts/", {
            "name": "Shop Cash Test", "account_type": "cash", "opening_balance": "100000.00",
        }, format="json").data
        bank = self.client.post("/api/v1/accounting/accounts/", {
            "name": "Meezan Bank Test", "account_type": "bank", "bank_name": "Meezan Bank", "opening_balance": "200000.00",
        }, format="json").data
        self.assertEqual(Decimal(str(cash["current_balance"])), Decimal("100000.00"))
        self.assertEqual(Decimal(str(bank["current_balance"])), Decimal("200000.00"))

        # Create clean supplier, customer, product
        sup = self.client.post("/api/v1/suppliers/", {"name": "Accounting Test Mill", "phone": "03005556677"}, format="json").data
        cust = self.client.post("/api/v1/customers/", {"full_name": "Accounting Buyer", "phone": "03115556677", "city": "Lahore"}, format="json").data
        prod = self.client.post("/api/v1/products/", {
            "name": "Accounting Test Boski", "sku": "FA-ACC-001", "purchase_price": "2000.00", "sale_price": "3000.00", "stock_qty": 0,
        }, format="json").data

        # 2. Purchase: 10 suits @ Rs. 2,000, pay Rs. 10,000 from cash, Rs. 10,000 remaining supplier payable
        pur = self.client.post("/api/v1/purchases/", {
            "supplier": sup["id"], "payment_method": "partial", "payment_account": cash["id"], "paid_amount": "10000.00",
            "items": [{"product": prod["id"], "quantity": 10, "purchase_rate": "2000.00"}],
        }, format="json")
        self.assertEqual(pur.status_code, 201)

        # 3. Sale: 3 suits @ Rs. 3,000 = Rs. 9,000; receive Rs. 5,000 in cash, Rs. 4,000 customer receivable
        sale = self.client.post("/api/v1/sales/", {
            "customer": cust["id"], "customer_name": cust["full_name"],
            "payment_method": "cash", "payment_account": cash["id"], "paid_amount": "5000.00",
            "items": [{"product": prod["id"], "quantity": 3, "unit_price": "3000.00"}],
        }, format="json")
        self.assertEqual(sale.status_code, 201)

        # 4. Expense: Rs. 2,000 electricity paid from bank
        elec_cat = ExpenseCategory.objects.get(name="Electricity")
        exp = self.client.post("/api/v1/accounting/expenses/", {
            "category": elec_cat.id, "title": "Monthly Shop Electricity", "amount": "2000.00",
            "paid_amount": "2000.00", "payment_account": bank["id"], "payment_method": "bank_transfer", "status": "approved",
        }, format="json")
        self.assertEqual(exp.status_code, 201)

        # Verify EXACT expected results from Section 10:
        cash_acc = FinancialAccount.objects.get(pk=cash["id"])
        bank_acc = FinancialAccount.objects.get(pk=bank["id"])
        self.assertEqual(cash_acc.current_balance, Decimal("95000.00"))   # 100,000 - 10,000 + 5,000
        self.assertEqual(bank_acc.current_balance, Decimal("198000.00"))  # 200,000 - 2,000
        self.assertEqual(Supplier.objects.get(pk=sup["id"]).current_balance, Decimal("10000.00"))
        self.assertEqual(Customer.objects.get(pk=cust["id"]).balance, Decimal("4000.00"))
        self.assertEqual(Product.objects.get(pk=prod["id"]).stock_qty, 7)

        pnl = self.client.get("/api/v1/accounting/profit-loss/?period=month").data
        self.assertEqual(Decimal(str(pnl["income"]["net_sales"])), Decimal("9000.00"))
        self.assertEqual(Decimal(str(pnl["cogs"])), Decimal("6000.00"))          # 3 x 2,000
        self.assertEqual(Decimal(str(pnl["gross_profit"])), Decimal("3000.00"))  # 9,000 - 6,000
        self.assertEqual(Decimal(str(pnl["operating_expenses"]["total"])), Decimal("2000.00"))
        self.assertEqual(Decimal(str(pnl["net_profit"])), Decimal("1000.00"))    # 3,000 - 2,000

        # 5. Account Transfer (Rs. 50,000 Cash -> Bank) MUST NOT affect Profit & Loss
        trf = self.client.post("/api/v1/accounting/transfers/", {
            "from_account": cash["id"], "to_account": bank["id"], "amount": "50000.00", "notes": "Cash deposit",
        }, format="json")
        self.assertEqual(trf.status_code, 201)
        self.assertEqual(FinancialAccount.objects.get(pk=cash["id"]).current_balance, Decimal("45000.00"))
        self.assertEqual(FinancialAccount.objects.get(pk=bank["id"]).current_balance, Decimal("248000.00"))
        pnl_after = self.client.get("/api/v1/accounting/profit-loss/?period=month").data
        self.assertEqual(Decimal(str(pnl_after["net_profit"])), Decimal("1000.00"))

        # 6. Verify EVERY JournalEntry balances (Total Debit == Total Credit)
        for je in JournalEntry.objects.all():
            agg = je.lines.aggregate(dr=Sum("debit"), cr=Sum("credit"))
            self.assertEqual(agg["dr"], agg["cr"], f"Unbalanced JE {je.entry_no}")
