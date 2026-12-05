"use client";
import { useParams } from "next/navigation";
import ErpShell from "@/components/erp/ErpShell";
import DashboardView from "@/components/erp/DashboardView";
import { CategoriesView, CollectionsView, InventoryView, ProductsErpView, StockLedgerView } from "@/components/erp/CatalogInventoryViews";
import { DirectSalesView, OrdersErpView, PurchasePaymentsView, PurchasesView, SuppliersView, WhatsAppInboxView } from "@/components/erp/PurchasingSalesViews";
import { CustomersErpView, NotificationsView, PaymentsView, ReportsView, ReturnsView, SettingsErpView, UsersRolesView } from "@/components/erp/FinanceAdminViews";
import { AccountsView, AccountTransfersView, OperatingExpensesView, ProfitLossView } from "@/components/erp/AccountingViews";

const VIEWS = {
  "": DashboardView,
  users: UsersRolesView,
  customers: CustomersErpView,
  suppliers: SuppliersView,
  collections: CollectionsView,
  categories: CategoriesView,
  products: ProductsErpView,
  purchases: PurchasesView,
  "purchase-payments": PurchasePaymentsView,
  inventory: InventoryView,
  "stock-ledger": StockLedgerView,
  sales: DirectSalesView,
  orders: OrdersErpView,
  "whatsapp-orders": WhatsAppInboxView,
  payments: PaymentsView,
  returns: ReturnsView,
  expenses: OperatingExpensesView,
  accounts: AccountsView,
  "account-transfers": AccountTransfersView,
  "profit-loss": ProfitLossView,
  reports: ReportsView,
  notifications: NotificationsView,
  settings: SettingsErpView,
};

export default function ErpModulePage() {
  const params = useParams();
  const slug = Array.isArray(params?.module) ? params.module[0] || "" : "";
  const View = VIEWS[slug] || DashboardView;
  return (
    <ErpShell>
      <View />
    </ErpShell>
  );
}
