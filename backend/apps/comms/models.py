from django.db import models
from apps.accounts.models import Customer
from apps.sales.models import Order


class WhatsAppMessage(models.Model):
    STATUSES = [
        ("inquiry", "Inquiry"),
        ("manual_review", "Pending Manual Review"),
        ("converted", "Converted to Order"),
        ("confirmed", "Confirmed"),
        ("rejected", "Rejected"),
    ]
    wa_message_id = models.CharField(max_length=120, blank=True, default="", db_index=True)
    phone = models.CharField(max_length=30, db_index=True)
    customer_name = models.CharField(max_length=150, blank=True, default="")
    customer = models.ForeignKey(Customer, null=True, blank=True, on_delete=models.SET_NULL, related_name="whatsapp_messages")
    message_body = models.TextField()
    parsed_payload = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=24, choices=STATUSES, default="inquiry", db_index=True)
    linked_order = models.ForeignKey(Order, null=True, blank=True, on_delete=models.SET_NULL, related_name="whatsapp_messages")
    internal_notes = models.TextField(blank=True, default="")
    received_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-received_at"]


class Notification(models.Model):
    title = models.CharField(max_length=160)
    message = models.TextField()
    category = models.CharField(max_length=40, db_index=True)
    link = models.CharField(max_length=250, blank=True, default="")
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


def notify(title, message, category="general", link="/admin"):
    return Notification.objects.create(title=title, message=message, category=category, link=link)
