import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { site } from "@/config/site";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || site.apiUrl;

export const erpApi = createApi({
  reducerPath: "erpApi",
  refetchOnMountOrArgChange: true,
  refetchOnFocus: true,
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE,
    prepareHeaders: (headers, { getState }) => {
      const token = getState()?.auth?.access || (typeof window !== "undefined" ? JSON.parse(localStorage.getItem("fa_erp_auth") || "{}")?.access : null);
      if (token) headers.set("authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: [
    "Auth", "Dashboard", "Products", "Collections", "Categories", "Colors",
    "Suppliers", "Purchases", "PurchasePayments", "Inventory", "StockLedger",
    "Orders", "Sales", "Payments", "Returns", "Expenses", "WhatsApp",
    "Notifications", "Users", "Roles", "Customers", "Wishlist", "Addresses",
    "Accounts", "Transfers", "ExpenseCategories", "ProfitLoss",
  ],
  endpoints: (b) => ({
    // Auth & Customer Portal
    login: b.mutation({ query: (body) => ({ url: "/auth/login/", method: "POST", body }), invalidatesTags: ["Auth"] }),
    register: b.mutation({ query: (body) => ({ url: "/auth/register/", method: "POST", body }), invalidatesTags: ["Auth"] }),
    getMe: b.query({ query: () => "/auth/me/", providesTags: ["Auth"] }),
    updateMe: b.mutation({ query: (body) => ({ url: "/auth/me/", method: "PATCH", body }), invalidatesTags: ["Auth"] }),
    getMyOrders: b.query({ query: () => "/orders/my_orders/", providesTags: ["Orders"] }),
    getAddresses: b.query({ query: () => "/customer/addresses/", providesTags: ["Addresses"] }),
    addAddress: b.mutation({ query: (body) => ({ url: "/customer/addresses/", method: "POST", body }), invalidatesTags: ["Addresses"] }),
    getWishlist: b.query({ query: () => "/customer/wishlist/", providesTags: ["Wishlist"] }),
    addWishlist: b.mutation({ query: (product_id) => ({ url: "/customer/wishlist/", method: "POST", body: { product_id } }), invalidatesTags: ["Wishlist"] }),
    removeWishlist: b.mutation({ query: (product_id) => ({ url: `/customer/wishlist/?product_id=${product_id}`, method: "DELETE" }), invalidatesTags: ["Wishlist"] }),

    // Catalog & Dynamic Storefront Filtering
    getFacets: b.query({ query: () => "/products/facets/", providesTags: ["Products", "Collections", "Categories"] }),
    getProducts: b.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") sp.set(k, String(v)); });
        return `/products/?${sp.toString()}`;
      },
      providesTags: ["Products"],
    }),
    createProduct: b.mutation({ query: (body) => ({ url: "/products/", method: "POST", body }), invalidatesTags: ["Products", "Inventory", "Dashboard"] }),
    updateProduct: b.mutation({ query: ({ id, ...body }) => ({ url: `/products/${id}/`, method: "PATCH", body }), invalidatesTags: ["Products", "Inventory"] }),
    deleteProduct: b.mutation({ query: (id) => ({ url: `/products/${id}/`, method: "DELETE" }), invalidatesTags: ["Products", "Inventory", "Dashboard"] }),
    getCollections: b.query({ query: () => "/collections/", providesTags: ["Collections"] }),
    createCollection: b.mutation({ query: (body) => ({ url: "/collections/", method: "POST", body }), invalidatesTags: ["Collections"] }),
    deleteCollection: b.mutation({ query: (id) => ({ url: `/collections/${id}/`, method: "DELETE" }), invalidatesTags: ["Collections"] }),
    getCategories: b.query({ query: () => "/categories/", providesTags: ["Categories"] }),
    createCategory: b.mutation({ query: (body) => ({ url: "/categories/", method: "POST", body }), invalidatesTags: ["Categories"] }),
    deleteCategory: b.mutation({ query: (id) => ({ url: `/categories/${id}/`, method: "DELETE" }), invalidatesTags: ["Categories"] }),
    getColors: b.query({ query: () => "/colors/", providesTags: ["Colors"] }),

    // ERP Dashboard & RBAC
    getDashboard: b.query({ query: () => "/reports/dashboard/", providesTags: ["Dashboard", "Orders", "Sales", "Purchases", "Inventory"] }),
    getRoles: b.query({ query: () => "/rbac/roles/", providesTags: ["Roles"] }),
    createRole: b.mutation({ query: (body) => ({ url: "/rbac/roles/", method: "POST", body }), invalidatesTags: ["Roles"] }),
    getStaffUsers: b.query({ query: () => "/rbac/users/", providesTags: ["Users"] }),
    createStaffUser: b.mutation({ query: (body) => ({ url: "/rbac/users/", method: "POST", body }), invalidatesTags: ["Users"] }),
    updateStaffUser: b.mutation({ query: ({ id, ...body }) => ({ url: `/rbac/users/${id}/`, method: "PATCH", body }), invalidatesTags: ["Users"] }),
    getAuditLogs: b.query({ query: () => "/rbac/audit-logs/" }),
    getCustomers: b.query({ query: (q = "") => `/customers/${q ? `?search=${encodeURIComponent(q)}` : ""}`, providesTags: ["Customers"] }),

    // Purchasing & Suppliers
    getSuppliers: b.query({ query: () => "/suppliers/", providesTags: ["Suppliers"] }),
    createSupplier: b.mutation({ query: (body) => ({ url: "/suppliers/", method: "POST", body }), invalidatesTags: ["Suppliers"] }),
    getPurchases: b.query({ query: () => "/purchases/", providesTags: ["Purchases"] }),
    createPurchase: b.mutation({ query: (body) => ({ url: "/purchases/", method: "POST", body }), invalidatesTags: ["Purchases", "Suppliers", "Inventory", "StockLedger", "Dashboard"] }),
    reversePurchase: b.mutation({ query: ({ id, ...body }) => ({ url: `/purchases/${id}/reverse/`, method: "POST", body }), invalidatesTags: ["Purchases", "Suppliers", "Inventory", "StockLedger", "Dashboard"] }),
    getPurchasePayments: b.query({ query: () => "/purchase-payments/", providesTags: ["PurchasePayments"] }),
    createPurchasePayment: b.mutation({ query: (body) => ({ url: "/purchase-payments/", method: "POST", body }), invalidatesTags: ["PurchasePayments", "Purchases", "Suppliers", "Dashboard"] }),

    // Inventory & Stock Ledger
    getInventorySummary: b.query({ query: () => "/inventory/summary/", providesTags: ["Inventory"] }),
    getStockLedger: b.query({ query: (q = "") => `/inventory/ledger/${q ? `?search=${encodeURIComponent(q)}` : ""}`, providesTags: ["StockLedger"] }),
    createStockAdjustment: b.mutation({ query: (body) => ({ url: "/inventory/adjustments/", method: "POST", body }), invalidatesTags: ["Inventory", "StockLedger", "Products"] }),

    // Orders, Direct Sales, Payments, Returns, Expenses
    getOrders: b.query({
      query: (params = {}) => {
        const sp = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => { if (v) sp.set(k, v); });
        return `/orders/?${sp.toString()}`;
      },
      providesTags: ["Orders"],
    }),
    createOrder: b.mutation({ query: (body) => ({ url: "/orders/", method: "POST", body }), invalidatesTags: ["Orders", "Inventory", "Dashboard", "Notifications"] }),
    updateOrderStatus: b.mutation({ query: ({ id, ...body }) => ({ url: `/orders/${id}/update_status/`, method: "POST", body }), invalidatesTags: ["Orders", "Inventory", "StockLedger", "Dashboard"] }),
    updateOrderPayment: b.mutation({ query: ({ id, ...body }) => ({ url: `/orders/${id}/update_payment/`, method: "POST", body }), invalidatesTags: ["Orders", "Payments", "Dashboard"] }),
    getDirectSales: b.query({ query: () => "/sales/", providesTags: ["Sales"] }),
    createDirectSale: b.mutation({ query: (body) => ({ url: "/sales/", method: "POST", body }), invalidatesTags: ["Sales", "Inventory", "StockLedger", "Dashboard"] }),
    getPayments: b.query({ query: () => "/payments/transactions/", providesTags: ["Payments"] }),
    initiateCardPayment: b.mutation({ query: (body) => ({ url: "/payments/initiate/", method: "POST", body }), invalidatesTags: ["Payments"] }),
    getReturns: b.query({ query: () => "/returns/", providesTags: ["Returns"] }),
    createReturn: b.mutation({ query: (body) => ({ url: "/returns/", method: "POST", body }), invalidatesTags: ["Returns", "Notifications"] }),
    approveReturn: b.mutation({ query: (id) => ({ url: `/returns/${id}/approve/`, method: "POST" }), invalidatesTags: ["Returns", "Orders", "Inventory", "StockLedger"] }),
    getExpenses: b.query({ query: () => "/expenses/", providesTags: ["Expenses"] }),
    createExpense: b.mutation({ query: (body) => ({ url: "/expenses/", method: "POST", body }), invalidatesTags: ["Expenses", "Dashboard"] }),

    // WhatsApp Inbox & Notifications
    getWhatsAppInbox: b.query({ query: (status = "") => `/whatsapp/inbox/${status ? `?status=${status}` : ""}`, providesTags: ["WhatsApp"] }),
    createWhatsAppEntry: b.mutation({ query: (body) => ({ url: "/whatsapp/inbox/", method: "POST", body }), invalidatesTags: ["WhatsApp"] }),
    convertWhatsAppToOrder: b.mutation({ query: ({ id, ...body }) => ({ url: `/whatsapp/inbox/${id}/convert_to_order/`, method: "POST", body }), invalidatesTags: ["WhatsApp", "Orders", "Dashboard"] }),
    getNotifications: b.query({ query: () => "/notifications/", providesTags: ["Notifications"] }),
    markNotificationRead: b.mutation({ query: (id) => ({ url: `/notifications/${id}/mark_read/`, method: "POST" }), invalidatesTags: ["Notifications"] }),
    markAllNotificationsRead: b.mutation({ query: () => ({ url: "/notifications/mark_all_read/", method: "POST" }), invalidatesTags: ["Notifications"] }),

    // Accounting, Financial Accounts, Transfers, Operating Expenses & P&L
    getFinancialAccounts: b.query({ query: () => "/accounting/accounts/", providesTags: ["Accounts"] }),
    createFinancialAccount: b.mutation({ query: (body) => ({ url: "/accounting/accounts/", method: "POST", body }), invalidatesTags: ["Accounts", "Dashboard", "ProfitLoss"] }),
    getAccountLedger: b.query({ query: ({ id, start = "", end = "", search = "" }) => `/accounting/accounts/${id}/ledger/?start=${start}&end=${end}&search=${encodeURIComponent(search)}`, providesTags: ["Accounts"] }),
    getAccountTransfers: b.query({ query: () => "/accounting/transfers/", providesTags: ["Transfers"] }),
    createAccountTransfer: b.mutation({ query: (body) => ({ url: "/accounting/transfers/", method: "POST", body }), invalidatesTags: ["Transfers", "Accounts", "Dashboard"] }),
    getExpenseCategories: b.query({ query: () => "/accounting/expense-categories/", providesTags: ["ExpenseCategories"] }),
    createExpenseCategory: b.mutation({ query: (body) => ({ url: "/accounting/expense-categories/", method: "POST", body }), invalidatesTags: ["ExpenseCategories"] }),
    getOperatingExpenses: b.query({ query: (params = {}) => { const sp = new URLSearchParams(params); return `/accounting/expenses/?${sp.toString()}`; }, providesTags: ["Expenses"] }),
    createOperatingExpense: b.mutation({ query: (body) => ({ url: "/accounting/expenses/", method: "POST", body }), invalidatesTags: ["Expenses", "Accounts", "Dashboard", "ProfitLoss"] }),
    approveOperatingExpense: b.mutation({ query: (id) => ({ url: `/accounting/expenses/${id}/approve/`, method: "POST" }), invalidatesTags: ["Expenses", "Dashboard", "ProfitLoss"] }),
    recordExpensePayment: b.mutation({ query: ({ id, ...body }) => ({ url: `/accounting/expenses/${id}/record_payment/`, method: "POST", body }), invalidatesTags: ["Expenses", "Accounts", "Dashboard"] }),
    deleteOperatingExpense: b.mutation({ query: (id) => ({ url: `/accounting/expenses/${id}/`, method: "DELETE" }), invalidatesTags: ["Expenses"] }),
    getProfitLoss: b.query({ query: ({ period = "month", start = "", end = "" } = {}) => `/accounting/profit-loss/?period=${period}&start=${start}&end=${end}`, providesTags: ["ProfitLoss", "Sales", "Orders", "Expenses", "Purchases"] }),
    receiveCustomerPayment: b.mutation({ query: (body) => ({ url: "/accounting/customer-payment/", method: "POST", body }), invalidatesTags: ["Customers", "Accounts", "Dashboard", "Payments"] }),
  }),
});

export const {
  useLoginMutation, useRegisterMutation, useGetMeQuery, useUpdateMeMutation,
  useGetMyOrdersQuery, useGetAddressesQuery, useAddAddressMutation,
  useGetWishlistQuery, useAddWishlistMutation, useRemoveWishlistMutation,
  useGetFacetsQuery, useGetProductsQuery, useCreateProductMutation, useUpdateProductMutation, useDeleteProductMutation,
  useGetCollectionsQuery, useCreateCollectionMutation, useDeleteCollectionMutation,
  useGetCategoriesQuery, useCreateCategoryMutation, useDeleteCategoryMutation, useGetColorsQuery,
  useGetDashboardQuery, useGetRolesQuery, useCreateRoleMutation, useGetStaffUsersQuery, useCreateStaffUserMutation, useUpdateStaffUserMutation,
  useGetAuditLogsQuery, useGetCustomersQuery,
  useGetSuppliersQuery, useCreateSupplierMutation, useGetPurchasesQuery, useCreatePurchaseMutation, useReversePurchaseMutation,
  useGetPurchasePaymentsQuery, useCreatePurchasePaymentMutation,
  useGetInventorySummaryQuery, useGetStockLedgerQuery, useCreateStockAdjustmentMutation,
  useGetOrdersQuery, useCreateOrderMutation, useUpdateOrderStatusMutation, useUpdateOrderPaymentMutation,
  useGetDirectSalesQuery, useCreateDirectSaleMutation, useGetPaymentsQuery, useInitiateCardPaymentMutation,
  useGetReturnsQuery, useCreateReturnMutation, useApproveReturnMutation, useGetExpensesQuery, useCreateExpenseMutation,
  useGetWhatsAppInboxQuery, useCreateWhatsAppEntryMutation, useConvertWhatsAppToOrderMutation,
  useGetNotificationsQuery, useMarkNotificationReadMutation, useMarkAllNotificationsReadMutation,
  useGetFinancialAccountsQuery, useCreateFinancialAccountMutation, useGetAccountLedgerQuery,
  useGetAccountTransfersQuery, useCreateAccountTransferMutation,
  useGetExpenseCategoriesQuery, useCreateExpenseCategoryMutation,
  useGetOperatingExpensesQuery, useCreateOperatingExpenseMutation, useApproveOperatingExpenseMutation,
  useRecordExpensePaymentMutation, useDeleteOperatingExpenseMutation,
  useGetProfitLossQuery, useReceiveCustomerPaymentMutation,
} = erpApi;
