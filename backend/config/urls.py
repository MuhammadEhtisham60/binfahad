from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts.views import (
    AuditLogViewSet, CustomerAddressViewSet, CustomerViewSet, RoleViewSet, StaffUserViewSet,
    login_view, me_view, password_reset_request_view, register_customer_view,
)
from apps.catalog.views import CategoryViewSet, CollectionViewSet, ColorViewSet, ProductViewSet, wishlist_view
from apps.inventory.views import StockAdjustmentViewSet, StockLedgerViewSet, inventory_summary_view
from apps.purchasing.views import PurchasePaymentViewSet, PurchaseViewSet, SupplierViewSet
from apps.sales.views import (
    DirectSaleViewSet, ExpenseViewSet, OrderViewSet, PaymentTransactionViewSet, ReturnExchangeViewSet,
    initiate_card_payment_view, payment_webhook_view,
)
from apps.comms.views import (
    NotificationViewSet, WhatsAppInboxViewSet, dashboard_analytics_view, export_report_view, whatsapp_webhook_view,
)
from apps.accounting.views import (
    AccountTransactionViewSet, AccountTransferViewSet, ChartOfAccountViewSet, ExpenseCategoryViewSet,
    FinancialAccountViewSet, JournalEntryViewSet, OperatingExpenseViewSet,
    party_ledger_view, profit_loss_view, receive_customer_payment_view,
)

router = DefaultRouter()
router.register("rbac/roles", RoleViewSet, basename="roles")
router.register("rbac/users", StaffUserViewSet, basename="staff-users")
router.register("rbac/audit-logs", AuditLogViewSet, basename="audit-logs")
router.register("customers", CustomerViewSet, basename="customers")
router.register("customer/addresses", CustomerAddressViewSet, basename="customer-addresses")
router.register("collections", CollectionViewSet, basename="collections")
router.register("categories", CategoryViewSet, basename="categories")
router.register("colors", ColorViewSet, basename="colors")
router.register("products", ProductViewSet, basename="products")
router.register("inventory/ledger", StockLedgerViewSet, basename="stock-ledger")
router.register("inventory/adjustments", StockAdjustmentViewSet, basename="stock-adjustments")
router.register("suppliers", SupplierViewSet, basename="suppliers")
router.register("purchases", PurchaseViewSet, basename="purchases")
router.register("purchase-payments", PurchasePaymentViewSet, basename="purchase-payments")
router.register("orders", OrderViewSet, basename="orders")
router.register("sales", DirectSaleViewSet, basename="direct-sales")
router.register("payments/transactions", PaymentTransactionViewSet, basename="payment-transactions")
router.register("returns", ReturnExchangeViewSet, basename="returns")
router.register("expenses", ExpenseViewSet, basename="expenses")
router.register("whatsapp/inbox", WhatsAppInboxViewSet, basename="whatsapp-inbox")
router.register("notifications", NotificationViewSet, basename="notifications")
router.register("accounting/coa", ChartOfAccountViewSet, basename="coa")
router.register("accounting/accounts", FinancialAccountViewSet, basename="financial-accounts")
router.register("accounting/transactions", AccountTransactionViewSet, basename="account-transactions")
router.register("accounting/transfers", AccountTransferViewSet, basename="account-transfers")
router.register("accounting/expense-categories", ExpenseCategoryViewSet, basename="expense-categories")
router.register("accounting/expenses", OperatingExpenseViewSet, basename="operating-expenses")
router.register("accounting/journal-entries", JournalEntryViewSet, basename="journal-entries")

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/v1/auth/login/", login_view),
    path("api/v1/auth/register/", register_customer_view),
    path("api/v1/auth/refresh/", TokenRefreshView.as_view()),
    path("api/v1/auth/me/", me_view),
    path("api/v1/auth/password-reset/", password_reset_request_view),
    path("api/v1/customer/wishlist/", wishlist_view),
    path("api/v1/inventory/summary/", inventory_summary_view),
    path("api/v1/payments/initiate/", initiate_card_payment_view),
    path("api/v1/payments/webhook/<str:gateway>/", payment_webhook_view),
    path("api/v1/whatsapp/webhook/", whatsapp_webhook_view),
    path("api/v1/reports/dashboard/", dashboard_analytics_view),
    path("api/v1/reports/export/", export_report_view),
    path("api/v1/accounting/profit-loss/", profit_loss_view),
    path("api/v1/accounting/party-ledger/", party_ledger_view),
    path("api/v1/accounting/customer-payment/", receive_customer_payment_view),
    path("api/v1/", include(router.urls)),
]

if not settings.USE_S3:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
