from datetime import date, timedelta
from decimal import Decimal
import io
from django.db import transaction
from django.db.models import Sum
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response

from .models import (
    AccountTransaction, AccountTransfer, ChartOfAccount, ExpenseCategory,
    ExpensePayment, FinancialAccount, JournalEntry, JournalEntryLine,
    OperatingExpense, PartyLedgerEntry, post_account_transaction, post_journal_entry,
    resolve_payment_account,
)
from apps.accounts.models import Customer, log_audit
from apps.accounts.permissions import ModulePermission
from apps.catalog.models import Product
from apps.purchasing.models import Purchase, Supplier
from apps.sales.models import DirectSale, Expense as LegacyExpense, Order, ReturnExchange


class ChartOfAccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChartOfAccount
        fields = ["id", "code", "name", "category", "is_system", "is_active"]


class FinancialAccountSerializer(serializers.ModelSerializer):
    total_received = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    total_paid = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    current_balance = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)

    class Meta:
        model = FinancialAccount
        fields = [
            "id", "name", "code", "account_type", "account_number", "bank_name",
            "opening_balance", "opening_balance_date", "total_received", "total_paid",
            "current_balance", "description", "is_active", "created_at",
        ]
        read_only_fields = ["code", "total_received", "total_paid", "current_balance", "created_at"]


class AccountTransactionSerializer(serializers.ModelSerializer):
    account_name = serializers.CharField(source="account.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)

    class Meta:
        model = AccountTransaction
        fields = [
            "id", "transaction_no", "account", "account_name", "transaction_date",
            "transaction_type", "direction", "amount", "running_balance",
            "reference_type", "reference_no", "description", "created_by_name", "created_at",
        ]
        read_only_fields = ["transaction_no", "running_balance"]


class AccountTransferSerializer(serializers.ModelSerializer):
    from_account_name = serializers.CharField(source="from_account.name", read_only=True)
    to_account_name = serializers.CharField(source="to_account.name", read_only=True)

    class Meta:
        model = AccountTransfer
        fields = [
            "id", "reference_no", "from_account", "from_account_name", "to_account",
            "to_account_name", "amount", "transfer_date", "notes", "status", "created_at",
        ]
        read_only_fields = ["reference_no", "status"]


class ExpenseCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ExpenseCategory
        fields = ["id", "name", "description", "is_active", "created_at"]


class ExpensePaymentSerializer(serializers.ModelSerializer):
    account_name = serializers.CharField(source="payment_account.name", read_only=True)

    class Meta:
        model = ExpensePayment
        fields = ["id", "reference_no", "expense", "payment_account", "account_name", "amount", "payment_method", "payment_date", "notes", "created_at"]
        read_only_fields = ["reference_no"]


class OperatingExpenseSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    account_name = serializers.CharField(source="payment_account.name", read_only=True)
    balance_due = serializers.DecimalField(max_digits=14, decimal_places=2, read_only=True)
    payments = ExpensePaymentSerializer(many=True, read_only=True)
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)

    class Meta:
        model = OperatingExpense
        fields = [
            "id", "expense_no", "expense_date", "category", "category_name", "title",
            "description", "amount", "paid_amount", "balance_due", "payment_account",
            "account_name", "payment_method", "payment_status", "status", "reference_no",
            "attachment_url", "notes", "created_by_name", "payments", "created_at",
        ]
        read_only_fields = ["expense_no", "paid_amount", "payment_status", "balance_due"]


class JournalEntryLineSerializer(serializers.ModelSerializer):
    coa_code = serializers.CharField(source="coa.code", read_only=True)
    coa_name = serializers.CharField(source="coa.name", read_only=True)

    class Meta:
        model = JournalEntryLine
        fields = ["id", "coa", "coa_code", "coa_name", "financial_account", "debit", "credit", "memo"]


class JournalEntrySerializer(serializers.ModelSerializer):
    lines = JournalEntryLineSerializer(many=True, read_only=True)

    class Meta:
        model = JournalEntry
        fields = ["id", "entry_no", "entry_date", "reference_type", "reference_no", "description", "status", "lines", "created_at"]


class PartyLedgerSerializer(serializers.ModelSerializer):
    account_name = serializers.CharField(source="payment_account.name", read_only=True)

    class Meta:
        model = PartyLedgerEntry
        fields = [
            "id", "party_type", "customer", "supplier", "entry_date", "entry_type",
            "reference_no", "debit", "credit", "balance_after", "payment_account",
            "account_name", "notes", "created_at",
        ]


class ChartOfAccountViewSet(viewsets.ModelViewSet):
    queryset = ChartOfAccount.objects.all()
    serializer_class = ChartOfAccountSerializer
    permission_classes = [ModulePermission]
    permission_module = "accounts"
    pagination_class = None


class FinancialAccountViewSet(viewsets.ModelViewSet):
    queryset = FinancialAccount.objects.all()
    serializer_class = FinancialAccountSerializer
    permission_classes = [ModulePermission]
    permission_module = "accounts"
    pagination_class = None

    @transaction.atomic
    def perform_create(self, serializer):
        acc = serializer.save()
        if acc.opening_balance > Decimal("0.00"):
            post_account_transaction(
                account=acc, tx_type="opening_balance", direction="in",
                amount=acc.opening_balance, reference_type="FinancialAccount",
                reference_no=f"OPEN-{acc.code}", description=f"Opening balance for {acc.name}",
                tx_date=acc.opening_balance_date, actor=self.request.user,
            )
            post_journal_entry(
                description=f"Opening balance: {acc.name}",
                reference_type="FinancialAccount", reference_no=f"OPEN-{acc.code}",
                entry_date=acc.opening_balance_date, actor=self.request.user,
                lines=[
                    ("1000", acc.opening_balance, 0, acc, f"Opening {acc.name}"),
                    ("3000", 0, acc.opening_balance, None, "Owner Opening Equity"),
                ],
            )
        log_audit(self.request, "accounts", "create_account", "FinancialAccount", acc.id, {"name": acc.name, "opening": str(acc.opening_balance)})

    def perform_update(self, serializer):
        # Prevent ordinary users from changing opening_balance after transactions exist
        inst = self.get_object()
        if "opening_balance" in serializer.validated_data and inst.transactions.exclude(transaction_type="opening_balance").exists():
            serializer.validated_data.pop("opening_balance", None)
        acc = serializer.save()
        log_audit(self.request, "accounts", "update_account", "FinancialAccount", acc.id)

    @action(detail=True, methods=["get"])
    def ledger(self, request, pk=None):
        acc = self.get_object()
        qs = acc.transactions.select_related("created_by").all()
        if request.query_params.get("start"):
            qs = qs.filter(transaction_date__gte=request.query_params["start"])
        if request.query_params.get("end"):
            qs = qs.filter(transaction_date__lte=request.query_params["end"])
        if request.query_params.get("search"):
            q = request.query_params["search"]
            qs = qs.filter(description__icontains=q) | qs.filter(reference_no__icontains=q)
        return Response({
            "account": FinancialAccountSerializer(acc).data,
            "transactions": AccountTransactionSerializer(qs[:200], many=True).data,
        })


class AccountTransactionViewSet(viewsets.ModelViewSet):
    queryset = AccountTransaction.objects.select_related("account", "created_by").all()
    serializer_class = AccountTransactionSerializer
    permission_classes = [ModulePermission]
    permission_module = "accounts"
    filterset_fields = ["account", "transaction_type", "direction"]
    search_fields = ["transaction_no", "reference_no", "description", "account__name"]
    http_method_names = ["get", "post", "head", "options"]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        d = request.data
        acc = FinancialAccount.objects.filter(pk=d.get("account")).first()
        amt = Decimal(str(d.get("amount") or "0"))
        direction = d.get("direction") if d.get("direction") in ("in", "out") else "in"
        tx_type = d.get("transaction_type") or ("money_received" if direction == "in" else "money_paid")
        if not acc or amt <= 0:
            return Response({"error": "Valid account and positive amount are required."}, status=400)
        tx = post_account_transaction(
            account=acc, tx_type=tx_type, direction=direction, amount=amt,
            reference_type="Manual", reference_no=d.get("reference_no") or "",
            description=d.get("description") or f"Manual {tx_type}", actor=request.user,
        )
        log_audit(request, "accounts", "manual_transaction", "AccountTransaction", tx.id, {"amount": str(amt), "direction": direction})
        return Response(AccountTransactionSerializer(tx).data, status=201)


class AccountTransferViewSet(viewsets.ModelViewSet):
    queryset = AccountTransfer.objects.select_related("from_account", "to_account")
    serializer_class = AccountTransferSerializer
    permission_classes = [ModulePermission]
    permission_module = "accounts"
    http_method_names = ["get", "post", "head", "options"]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        d = request.data
        from_acc = FinancialAccount.objects.select_for_update().filter(pk=d.get("from_account")).first()
        to_acc = FinancialAccount.objects.select_for_update().filter(pk=d.get("to_account")).first()
        amt = Decimal(str(d.get("amount") or "0")).quantize(Decimal("0.01"))
        if not from_acc or not to_acc or from_acc.id == to_acc.id:
            return Response({"error": "Select two different accounts."}, status=400)
        if amt <= 0:
            return Response({"error": "Transfer amount must be positive."}, status=400)
        trf = AccountTransfer.objects.create(
            from_account=from_acc, to_account=to_acc, amount=amt,
            transfer_date=d.get("transfer_date") or timezone.localdate(),
            notes=d.get("notes") or "", created_by=request.user,
        )
        post_account_transaction(
            account=from_acc, tx_type="account_transfer", direction="out", amount=amt,
            reference_type="AccountTransfer", reference_no=trf.reference_no,
            description=f"Transfer to {to_acc.name}", tx_date=trf.transfer_date, actor=request.user,
        )
        post_account_transaction(
            account=to_acc, tx_type="account_transfer", direction="in", amount=amt,
            reference_type="AccountTransfer", reference_no=trf.reference_no,
            description=f"Transfer from {from_acc.name}", tx_date=trf.transfer_date, actor=request.user,
        )
        # Double-entry internal asset transfer — never affects P&L
        post_journal_entry(
            description=f"Account Transfer {from_acc.name} -> {to_acc.name}",
            reference_type="AccountTransfer", reference_no=trf.reference_no,
            entry_date=trf.transfer_date, actor=request.user,
            lines=[("1000", amt, 0, to_acc, f"In: {to_acc.name}"), ("1000", 0, amt, from_acc, f"Out: {from_acc.name}")],
        )
        log_audit(request, "accounts", "account_transfer", "AccountTransfer", trf.id, {"amount": str(amt)})
        return Response(AccountTransferSerializer(trf).data, status=201)


class ExpenseCategoryViewSet(viewsets.ModelViewSet):
    queryset = ExpenseCategory.objects.all()
    serializer_class = ExpenseCategorySerializer
    permission_classes = [ModulePermission]
    permission_module = "expenses"
    pagination_class = None


class OperatingExpenseViewSet(viewsets.ModelViewSet):
    queryset = OperatingExpense.objects.select_related("category", "payment_account", "created_by").prefetch_related("payments__payment_account")
    serializer_class = OperatingExpenseSerializer
    permission_classes = [ModulePermission]
    permission_module = "expenses"
    filterset_fields = ["category", "payment_status", "status", "payment_method"]
    search_fields = ["expense_no", "title", "reference_no", "notes"]

    def _record_payment_internal(self, exp: OperatingExpense, acc: FinancialAccount, amt: Decimal, method: str, pay_date, notes: str, actor):
        amt = min(exp.balance_due, Decimal(str(amt)).quantize(Decimal("0.01")))
        if amt <= 0:
            return None
        ep = ExpensePayment.objects.create(
            expense=exp, payment_account=acc, amount=amt, payment_method=method,
            payment_date=pay_date or timezone.localdate(), notes=notes, created_by=actor,
        )
        post_account_transaction(
            account=acc, tx_type="expense_payment", direction="out", amount=amt,
            reference_type="ExpensePayment", reference_no=ep.reference_no,
            description=f"Expense {exp.expense_no}: {exp.title}", tx_date=ep.payment_date, actor=actor,
        )
        post_journal_entry(
            description=f"Expense Payment: {exp.title} ({exp.expense_no})",
            reference_type="ExpensePayment", reference_no=ep.reference_no,
            entry_date=ep.payment_date, actor=actor,
            lines=[("6000", amt, 0, None, exp.category.name), ("1000", 0, amt, acc, acc.name)],
        )
        exp.paid_amount = (exp.paid_amount + amt).quantize(Decimal("0.01"))
        exp.payment_status = "paid" if exp.paid_amount >= exp.amount else ("partial" if exp.paid_amount > 0 else "unpaid")
        exp.save(update_fields=["paid_amount", "payment_status"])
        return ep

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        d = request.data
        cat = ExpenseCategory.objects.filter(pk=d.get("category")).first()
        if not cat:
            return Response({"error": "Valid expense category is required."}, status=400)
        amt = Decimal(str(d.get("amount") or "0")).quantize(Decimal("0.01"))
        if amt <= 0:
            return Response({"error": "Expense amount must be greater than 0."}, status=400)

        method = d.get("payment_method") or "cash"
        acc = resolve_payment_account(d.get("payment_account"), method)
        status_val = d.get("status") if d.get("status") in ("draft", "approved") else "approved"
        pay_now = Decimal(str(d.get("paid_amount") if d.get("paid_amount") not in (None, "") else (amt if status_val == "approved" else "0")))

        exp = OperatingExpense.objects.create(
            expense_date=d.get("expense_date") or timezone.localdate(),
            category=cat,
            title=(d.get("title") or "").strip() or cat.name,
            description=d.get("description") or "",
            amount=amt,
            paid_amount=Decimal("0.00"),
            payment_account=acc,
            payment_method=method,
            payment_status="unpaid",
            status=status_val,
            reference_no=d.get("reference_no") or "",
            attachment_url=d.get("attachment_url") or "",
            notes=d.get("notes") or "",
            created_by=request.user,
            approved_by=request.user if status_val == "approved" else None,
        )
        if status_val == "approved" and pay_now > 0 and acc:
            self._record_payment_internal(exp, acc, pay_now, method, exp.expense_date, f"Initial payment for {exp.expense_no}", request.user)

        log_audit(request, "expenses", "create_expense", "OperatingExpense", exp.id, {"expense_no": exp.expense_no, "amount": str(amt)})
        return Response(OperatingExpenseSerializer(exp).data, status=201)

    def destroy(self, request, *args, **kwargs):
        exp = self.get_object()
        if exp.status != "draft" or exp.paid_amount > 0:
            return Response({"error": "Only unpaid draft expenses can be deleted. Cancel approved expenses instead."}, status=400)
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def approve(self, request, pk=None):
        exp = OperatingExpense.objects.select_for_update().get(pk=pk)
        exp.status = "approved"
        exp.approved_by = request.user
        exp.save(update_fields=["status", "approved_by"])
        log_audit(request, "expenses", "approve_expense", "OperatingExpense", exp.id)
        return Response(OperatingExpenseSerializer(exp).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def record_payment(self, request, pk=None):
        exp = OperatingExpense.objects.select_for_update().get(pk=pk)
        if exp.status != "approved":
            return Response({"error": "Approve expense before recording payments."}, status=400)
        amt = Decimal(str(request.data.get("amount") or "0"))
        method = request.data.get("payment_method") or exp.payment_method
        acc = resolve_payment_account(request.data.get("payment_account") or exp.payment_account_id, method)
        if not acc or amt <= 0:
            return Response({"error": "Valid payment account and positive amount are required."}, status=400)
        ep = self._record_payment_internal(exp, acc, amt, method, request.data.get("payment_date"), request.data.get("notes") or "", request.user)
        if not ep:
            return Response({"error": "Expense is already fully paid."}, status=400)
        log_audit(request, "expenses", "expense_payment", "OperatingExpense", exp.id, {"amount": str(ep.amount)})
        return Response(OperatingExpenseSerializer(exp).data)


class JournalEntryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = JournalEntry.objects.prefetch_related("lines__coa").all()
    serializer_class = JournalEntrySerializer
    permission_classes = [ModulePermission]
    permission_module = "accounts"


@api_view(["GET"])
@permission_classes([ModulePermission])
def party_ledger_view(request):
    party_type = request.query_params.get("party_type", "customer")
    party_id = request.query_params.get("party_id")
    qs = PartyLedgerEntry.objects.select_related("payment_account").filter(party_type=party_type)
    if party_type == "customer" and party_id:
        qs = qs.filter(customer_id=party_id)
    elif party_type == "supplier" and party_id:
        qs = qs.filter(supplier_id=party_id)
    return Response(PartyLedgerSerializer(qs[:200], many=True).data)

party_ledger_view.cls.permission_module = "accounts"


@api_view(["POST"])
@permission_classes([ModulePermission])
@transaction.atomic
def receive_customer_payment_view(request):
    d = request.data
    cust = Customer.objects.select_for_update().filter(pk=d.get("customer")).first()
    amt = Decimal(str(d.get("amount") or "0")).quantize(Decimal("0.01"))
    acc = resolve_payment_account(d.get("payment_account"), d.get("payment_method") or "cash")
    if not cust or not acc or amt <= 0:
        return Response({"error": "Valid customer, payment account, and positive amount are required."}, status=400)

    cust.balance = max(Decimal("0.00"), (cust.balance - amt).quantize(Decimal("0.01")))
    cust.save(update_fields=["balance"])
    ref = f"CREC-{int(timezone.now().timestamp()) % 1000000}"

    post_account_transaction(
        account=acc, tx_type="customer_payment", direction="in", amount=amt,
        reference_type="CustomerPayment", reference_no=ref,
        description=f"Payment received from {cust.full_name}", actor=request.user,
    )
    PartyLedgerEntry.objects.create(
        party_type="customer", customer=cust, entry_type="payment", reference_no=ref,
        debit=Decimal("0.00"), credit=amt, balance_after=cust.balance, payment_account=acc,
        notes=d.get("notes") or "Customer payment received", created_by=request.user,
    )
    post_journal_entry(
        description=f"Customer Receipt: {cust.full_name}",
        reference_type="CustomerPayment", reference_no=ref, actor=request.user,
        lines=[("1000", amt, 0, acc, acc.name), ("1100", 0, amt, None, f"Receivable: {cust.full_name}")],
    )
    log_audit(request, "payments", "customer_payment", "Customer", cust.id, {"amount": str(amt), "account": acc.name})
    return Response({"ok": True, "reference_no": ref, "new_customer_balance": float(cust.balance), "account_balance": float(acc.current_balance)}, status=201)

receive_customer_payment_view.cls.permission_module = "payments"


def _resolve_date_range(params):
    today = timezone.localdate()
    period = params.get("period") or "month"
    if period == "today":
        return today, today
    if period == "week":
        return today - timedelta(days=today.weekday()), today
    if period == "prev_month":
        first_this = today.replace(day=1)
        last_prev = first_this - timedelta(days=1)
        return last_prev.replace(day=1), last_prev
    if period == "year":
        return date(today.year, 1, 1), today
    if period == "custom":
        s = date.fromisoformat(params["start"]) if params.get("start") else today.replace(day=1)
        e = date.fromisoformat(params["end"]) if params.get("end") else today
        return s, e
    if period == "all":
        return date(2020, 1, 1), today
    return today.replace(day=1), today


@api_view(["GET"])
@permission_classes([ModulePermission])
def profit_loss_view(request):
    start_d, end_d = _resolve_date_range(request.query_params)

    # Orders & Direct Sales within reporting period (exclude cancelled orders)
    orders = Order.objects.exclude(status="cancelled").filter(created_at__date__gte=start_d, created_at__date__lte=end_d)
    sales = DirectSale.objects.filter(sale_date__gte=start_d, sale_date__lte=end_d)

    website_sales = orders.filter(source="website").aggregate(t=Sum("subtotal"))["t"] or Decimal("0.00")
    whatsapp_sales = orders.filter(source="whatsapp").aggregate(t=Sum("subtotal"))["t"] or Decimal("0.00")
    other_order_sales = orders.filter(source__in=["manual", "other"]).aggregate(t=Sum("subtotal"))["t"] or Decimal("0.00")
    direct_sales = sales.aggregate(t=Sum("subtotal"))["t"] or Decimal("0.00")

    gross_sales = website_sales + whatsapp_sales + other_order_sales + direct_sales
    discounts = (orders.aggregate(t=Sum("discount"))["t"] or Decimal("0.00")) + (sales.aggregate(t=Sum("discount"))["t"] or Decimal("0.00"))
    sales_returns = ReturnExchange.objects.filter(
        status__in=["approved", "completed"], created_at__date__gte=start_d, created_at__date__lte=end_d
    ).aggregate(t=Sum("refund_amount"))["t"] or Decimal("0.00")

    net_sales = (gross_sales - discounts - sales_returns).quantize(Decimal("0.01"))

    # COGS strictly from actual inventory cost of sold units (never purchase payments!)
    cogs = ((orders.aggregate(t=Sum("cost_total"))["t"] or Decimal("0.00")) + (sales.aggregate(t=Sum("cost_total"))["t"] or Decimal("0.00"))).quantize(Decimal("0.01"))
    gross_profit = (net_sales - cogs).quantize(Decimal("0.01"))

    # Operating Expenses: ONLY approved operating expenses (excludes stock purchases & supplier payments)
    op_exps = OperatingExpense.objects.filter(status="approved", expense_date__gte=start_d, expense_date__lte=end_d)
    legacy_exps = LegacyExpense.objects.filter(expense_date__gte=start_d, expense_date__lte=end_d)

    exp_breakdown = {}
    for row in op_exps.values("category__name").annotate(total=Sum("amount")):
        k = row["category__name"] or "Other Expenses"
        exp_breakdown[k] = exp_breakdown.get(k, Decimal("0.00")) + (row["total"] or Decimal("0.00"))
    for row in legacy_exps.values("category").annotate(total=Sum("amount")):
        k = row["category"] or "Other Expenses"
        exp_breakdown[k] = exp_breakdown.get(k, Decimal("0.00")) + (row["total"] or Decimal("0.00"))

    total_expenses = sum(exp_breakdown.values(), Decimal("0.00")).quantize(Decimal("0.01"))
    net_profit = (gross_profit - total_expenses).quantize(Decimal("0.01"))

    gross_margin = float((gross_profit / net_sales * Decimal("100")).quantize(Decimal("0.01"))) if net_sales > 0 else 0.0
    net_margin = float((net_profit / net_sales * Decimal("100")).quantize(Decimal("0.01"))) if net_sales > 0 else 0.0

    # Balance Sheet Snapshot
    accounts = list(FinancialAccount.objects.filter(is_active=True))
    cash_balance = sum((a.current_balance for a in accounts if a.account_type == "cash"), Decimal("0.00"))
    bank_balance = sum((a.current_balance for a in accounts if a.account_type == "bank"), Decimal("0.00"))
    wallet_balance = sum((a.current_balance for a in accounts if a.account_type == "mobile_wallet"), Decimal("0.00"))
    receivables = Customer.objects.aggregate(t=Sum("balance"))["t"] or Decimal("0.00")
    payables = Supplier.objects.aggregate(t=Sum("current_balance"))["t"] or Decimal("0.00")
    inv_val = sum((Decimal(max(0, p.stock_qty)) * (p.avg_cost if p.avg_cost > 0 else p.purchase_price) for p in Product.objects.all()), Decimal("0.00"))
    period_purchases = Purchase.objects.filter(status="posted", purchase_date__gte=start_d, purchase_date__lte=end_d).aggregate(t=Sum("total_amount"))["t"] or Decimal("0.00")

    return Response({
        "period": {"start": str(start_d), "end": str(end_d)},
        "income": {
            "direct_sales": float(direct_sales),
            "website_sales": float(website_sales),
            "whatsapp_sales": float(whatsapp_sales),
            "other_sales": float(other_order_sales),
            "gross_sales": float(gross_sales),
            "discounts": float(discounts),
            "sales_returns": float(sales_returns),
            "net_sales": float(net_sales),
        },
        "cogs": float(cogs),
        "gross_profit": float(gross_profit),
        "gross_margin_pct": gross_margin,
        "operating_expenses": {
            "total": float(total_expenses),
            "breakdown": [{"category": k, "amount": float(v)} for k, v in sorted(exp_breakdown.items(), key=lambda x: -x[1])],
        },
        "net_profit": float(net_profit),
        "net_margin_pct": net_margin,
        "position": {
            "cash_in_hand": float(cash_balance),
            "bank_balance": float(bank_balance),
            "wallet_balance": float(wallet_balance),
            "customer_receivables": float(receivables),
            "supplier_payables": float(payables),
            "inventory_value": float(inv_val),
            "period_purchases": float(period_purchases),
        },
    })

profit_loss_view.cls.permission_module = "profit_loss"
