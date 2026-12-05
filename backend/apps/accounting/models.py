from decimal import Decimal
import time
import random
from django.db import models, transaction
from django.db.models import Sum
from django.utils import timezone
from apps.accounts.models import Customer, User


def gen_acc_ref(prefix):
    return f"{prefix}-{int(time.time()) % 1000000}-{random.randint(100, 999)}"

def gen_acode(): return gen_acc_ref("ACC")
def gen_atxn(): return gen_acc_ref("ATXN")
def gen_trf(): return gen_acc_ref("TRF")
def gen_je(): return gen_acc_ref("JE")
def gen_oexp(): return gen_acc_ref("OEXP")
def gen_epay(): return gen_acc_ref("EPAY")


class ChartOfAccount(models.Model):
    CATEGORIES = [
        ("asset", "Asset"),
        ("liability", "Liability"),
        ("equity", "Equity"),
        ("revenue", "Revenue"),
        ("cogs", "Cost of Goods Sold"),
        ("expense", "Operating Expense"),
    ]
    code = models.CharField(max_length=20, unique=True, db_index=True)
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=20, choices=CATEGORIES, db_index=True)
    is_system = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} - {self.name}"


class FinancialAccount(models.Model):
    ACCOUNT_TYPES = [
        ("cash", "Cash in Hand"),
        ("bank", "Bank Account"),
        ("mobile_wallet", "Mobile Wallet"),
        ("other", "Other Financial Account"),
    ]
    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=40, unique=True, default=gen_acode)
    account_type = models.CharField(max_length=24, choices=ACCOUNT_TYPES, default="cash", db_index=True)
    account_number = models.CharField(max_length=80, blank=True, default="")
    bank_name = models.CharField(max_length=120, blank=True, default="")
    opening_balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    opening_balance_date = models.DateField(default=timezone.localdate)
    coa = models.ForeignKey(ChartOfAccount, null=True, blank=True, on_delete=models.SET_NULL, related_name="financial_accounts")
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["account_type", "name"]

    @property
    def total_received(self) -> Decimal:
        agg = self.transactions.filter(direction="in").exclude(transaction_type="opening_balance").aggregate(t=Sum("amount"))["t"]
        return agg or Decimal("0.00")

    @property
    def total_paid(self) -> Decimal:
        agg = self.transactions.filter(direction="out").aggregate(t=Sum("amount"))["t"]
        return agg or Decimal("0.00")

    @property
    def current_balance(self) -> Decimal:
        # Always calculated from opening balance + money received - money paid
        return (self.opening_balance + self.total_received - self.total_paid).quantize(Decimal("0.01"))

    def __str__(self):
        return f"{self.name} ({self.get_account_type_display()})"


class AccountTransaction(models.Model):
    TX_TYPES = [
        ("opening_balance", "Opening Balance"),
        ("money_received", "Money Received"),
        ("money_paid", "Money Paid"),
        ("account_transfer", "Account Transfer"),
        ("sale_receipt", "Sale Receipt"),
        ("purchase_payment", "Purchase Payment"),
        ("expense_payment", "Expense Payment"),
        ("customer_payment", "Customer Payment"),
        ("supplier_payment", "Supplier Payment"),
        ("refund", "Refund"),
        ("manual_adjustment", "Manual Adjustment"),
    ]
    DIRECTIONS = [("in", "Money In (Credit)"), ("out", "Money Out (Debit)")]

    transaction_no = models.CharField(max_length=60, unique=True, default=gen_atxn)
    account = models.ForeignKey(FinancialAccount, on_delete=models.PROTECT, related_name="transactions")
    transaction_date = models.DateField(default=timezone.localdate, db_index=True)
    transaction_type = models.CharField(max_length=32, choices=TX_TYPES, db_index=True)
    direction = models.CharField(max_length=6, choices=DIRECTIONS)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    running_balance = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    reference_type = models.CharField(max_length=60, blank=True, default="")
    reference_no = models.CharField(max_length=80, blank=True, default="", db_index=True)
    description = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-transaction_date", "-id"]
        indexes = [models.Index(fields=["account", "transaction_date"])]


class AccountTransfer(models.Model):
    STATUSES = [("posted", "Posted"), ("reversed", "Reversed")]
    reference_no = models.CharField(max_length=60, unique=True, default=gen_trf)
    from_account = models.ForeignKey(FinancialAccount, on_delete=models.PROTECT, related_name="transfers_out")
    to_account = models.ForeignKey(FinancialAccount, on_delete=models.PROTECT, related_name="transfers_in")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    transfer_date = models.DateField(default=timezone.localdate, db_index=True)
    notes = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUSES, default="posted")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-transfer_date", "-id"]


class JournalEntry(models.Model):
    STATUSES = [("draft", "Draft"), ("posted", "Posted"), ("reversed", "Reversed")]
    entry_no = models.CharField(max_length=60, unique=True, default=gen_je)
    entry_date = models.DateField(default=timezone.localdate, db_index=True)
    reference_type = models.CharField(max_length=60, blank=True, default="")
    reference_no = models.CharField(max_length=80, blank=True, default="", db_index=True)
    description = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUSES, default="posted")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-entry_date", "-id"]


class JournalEntryLine(models.Model):
    entry = models.ForeignKey(JournalEntry, on_delete=models.CASCADE, related_name="lines")
    coa = models.ForeignKey(ChartOfAccount, on_delete=models.PROTECT, related_name="journal_lines")
    financial_account = models.ForeignKey(FinancialAccount, null=True, blank=True, on_delete=models.SET_NULL)
    debit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    credit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    memo = models.CharField(max_length=255, blank=True, default="")


class ExpenseCategory(models.Model):
    name = models.CharField(max_length=120, unique=True)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "Expense Categories"

    def __str__(self):
        return self.name


class OperatingExpense(models.Model):
    PAYMENT_METHODS = [
        ("cash", "Cash"),
        ("bank_transfer", "Bank Transfer"),
        ("online", "Online Payment"),
        ("other", "Other"),
    ]
    PAYMENT_STATUSES = [
        ("paid", "Paid"),
        ("partial", "Partially Paid"),
        ("unpaid", "Unpaid"),
    ]
    STATUSES = [
        ("draft", "Draft"),
        ("approved", "Approved"),
        ("cancelled", "Cancelled"),
    ]

    expense_no = models.CharField(max_length=60, unique=True, default=gen_oexp)
    expense_date = models.DateField(default=timezone.localdate, db_index=True)
    category = models.ForeignKey(ExpenseCategory, on_delete=models.PROTECT, related_name="expenses")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    paid_amount = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    payment_account = models.ForeignKey(FinancialAccount, null=True, blank=True, on_delete=models.SET_NULL, related_name="expenses")
    payment_method = models.CharField(max_length=24, choices=PAYMENT_METHODS, default="cash")
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUSES, default="unpaid", db_index=True)
    status = models.CharField(max_length=20, choices=STATUSES, default="approved", db_index=True)
    reference_no = models.CharField(max_length=80, blank=True, default="")
    attachment_url = models.CharField(max_length=500, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_expenses")
    approved_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="approved_expenses")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-expense_date", "-id"]

    @property
    def balance_due(self) -> Decimal:
        return max(Decimal("0.00"), (self.amount - self.paid_amount).quantize(Decimal("0.01")))


class ExpensePayment(models.Model):
    reference_no = models.CharField(max_length=60, unique=True, default=gen_epay)
    expense = models.ForeignKey(OperatingExpense, on_delete=models.PROTECT, related_name="payments")
    payment_account = models.ForeignKey(FinancialAccount, on_delete=models.PROTECT, related_name="expense_payments")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_method = models.CharField(max_length=24, default="cash")
    payment_date = models.DateField(default=timezone.localdate, db_index=True)
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-payment_date", "-id"]


class PartyLedgerEntry(models.Model):
    PARTY_TYPES = [("customer", "Customer"), ("supplier", "Supplier")]
    ENTRY_TYPES = [
        ("opening", "Opening Balance"),
        ("sale", "Sale"),
        ("purchase", "Purchase"),
        ("payment", "Payment"),
        ("return", "Return"),
        ("refund", "Refund"),
        ("adjustment", "Adjustment"),
    ]
    party_type = models.CharField(max_length=16, choices=PARTY_TYPES, db_index=True)
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.CASCADE, related_name="ledger_entries")
    supplier = models.ForeignKey("purchasing.Supplier", null=True, blank=True, on_delete=models.CASCADE, related_name="ledger_entries")
    entry_date = models.DateField(default=timezone.localdate, db_index=True)
    entry_type = models.CharField(max_length=20, choices=ENTRY_TYPES, db_index=True)
    reference_no = models.CharField(max_length=80, blank=True, default="", db_index=True)
    debit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    credit = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    balance_after = models.DecimalField(max_digits=14, decimal_places=2, default=Decimal("0.00"))
    payment_account = models.ForeignKey(FinancialAccount, null=True, blank=True, on_delete=models.SET_NULL)
    notes = models.TextField(blank=True, default="")
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-entry_date", "-id"]


# --- Double-Entry Accounting Service Layer ---

DEFAULT_COA = [
    ("1000", "Cash & Bank Accounts", "asset"),
    ("1100", "Customer Receivables", "asset"),
    ("1200", "Inventory Asset", "asset"),
    ("2000", "Supplier Payables", "liability"),
    ("3000", "Owner Opening Equity", "equity"),
    ("4000", "Sales Revenue", "revenue"),
    ("4100", "Sales Returns", "revenue"),
    ("4200", "Sales Discounts", "revenue"),
    ("5000", "Cost of Goods Sold (COGS)", "cogs"),
    ("6000", "Operating Expenses", "expense"),
]


def get_coa(code: str) -> ChartOfAccount:
    obj = ChartOfAccount.objects.filter(code=code).first()
    if obj:
        return obj
    for c, name, cat in DEFAULT_COA:
        ChartOfAccount.objects.get_or_create(code=c, defaults={"name": name, "category": cat, "is_system": True})
    return ChartOfAccount.objects.get(code=code)


@transaction.atomic
def post_journal_entry(*, description: str, lines: list, reference_type: str = "", reference_no: str = "", entry_date=None, actor=None):
    """
    Creates a balanced double-entry JournalEntry.
    `lines` is a list of tuples: (coa_code, debit, credit, financial_account_or_None, memo).
    Raises ValueError if Total Debit != Total Credit.
    """
    tot_dr = sum((Decimal(str(l[1] or 0)) for l in lines), Decimal("0.00")).quantize(Decimal("0.01"))
    tot_cr = sum((Decimal(str(l[2] or 0)) for l in lines), Decimal("0.00")).quantize(Decimal("0.01"))
    if tot_dr != tot_cr:
        raise ValueError(f"Unbalanced journal entry: DR {tot_dr} != CR {tot_cr}")
    if tot_dr <= Decimal("0.00"):
        return None
    je = JournalEntry.objects.create(
        entry_date=entry_date or timezone.localdate(),
        reference_type=reference_type,
        reference_no=reference_no,
        description=description,
        status="posted",
        created_by=actor if (actor and getattr(actor, "is_authenticated", False)) else None,
    )
    for coa_code, dr, cr, fin_acc, memo in lines:
        dr_d = Decimal(str(dr or 0)).quantize(Decimal("0.01"))
        cr_d = Decimal(str(cr or 0)).quantize(Decimal("0.01"))
        if dr_d == 0 and cr_d == 0:
            continue
        JournalEntryLine.objects.create(
            entry=je, coa=get_coa(coa_code), financial_account=fin_acc, debit=dr_d, credit=cr_d, memo=memo or "",
        )
    return je


@transaction.atomic
def post_account_transaction(
    *,
    account: FinancialAccount,
    tx_type: str,
    direction: str,
    amount: Decimal,
    reference_type: str = "",
    reference_no: str = "",
    description: str = "",
    tx_date=None,
    actor=None,
):
    amt = Decimal(str(amount)).quantize(Decimal("0.01"))
    if amt <= Decimal("0.00"):
        return None
    acc = FinancialAccount.objects.select_for_update().get(pk=account.pk)
    # Prevent duplicate account transaction for the exact same reference + type + direction
    if reference_no and tx_type != "manual_adjustment":
        existing = AccountTransaction.objects.filter(
            account=acc, transaction_type=tx_type, direction=direction, reference_no=reference_no
        ).first()
        if existing:
            return existing

    if tx_type == "opening_balance":
        new_bal = amt
    else:
        cur = acc.current_balance
        new_bal = (cur + amt) if direction == "in" else (cur - amt)

    return AccountTransaction.objects.create(
        account=acc,
        transaction_date=tx_date or timezone.localdate(),
        transaction_type=tx_type,
        direction=direction,
        amount=amt,
        running_balance=new_bal.quantize(Decimal("0.01")),
        reference_type=reference_type,
        reference_no=reference_no,
        description=description,
        created_by=actor if (actor and getattr(actor, "is_authenticated", False)) else None,
    )


def resolve_payment_account(account_id=None, payment_method="cash"):
    if account_id:
        acc = FinancialAccount.objects.filter(pk=account_id, is_active=True).first()
        if acc:
            return acc
    atype = "cash" if payment_method in ("cash", "cod") else "bank"
    return FinancialAccount.objects.filter(account_type=atype, is_active=True).first() or FinancialAccount.objects.filter(is_active=True).first()
