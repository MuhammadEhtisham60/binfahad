from django.contrib import admin
from apps.accounts.models import AuditLog, Customer, CustomerAddress, Role, User
from apps.catalog.models import Category, Collection, Color, Product, ProductImage, ProductVariant, WishlistItem
from apps.inventory.models import StockAdjustment, StockLedger
from apps.purchasing.models import Purchase, PurchaseItem, PurchasePayment, Supplier
from apps.sales.models import DirectSale, DirectSaleItem, Expense, Order, OrderItem, PaymentTransaction, ReturnExchange
from apps.comms.models import Notification, WhatsAppMessage

admin.site.site_header = "Bin Fahad — Django Admin"
admin.site.site_title = "Bin Fahad Admin"
admin.site.index_title = "ERP & Store Database Administration"

for model in [
    Role, User, Customer, CustomerAddress, AuditLog,
    Collection, Category, Color, Product, ProductVariant, ProductImage, WishlistItem,
    StockLedger, StockAdjustment,
    Supplier, Purchase, PurchaseItem, PurchasePayment,
    Order, OrderItem, DirectSale, DirectSaleItem, PaymentTransaction, ReturnExchange, Expense,
    WhatsAppMessage, Notification,
]:
    if not admin.site.is_registered(model):
        admin.site.register(model)
