# accounts/models.py
from datetime import timedelta
import uuid
from django.utils import timezone
from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    """
    App-level roles without changing Django's default User model.
    - CUSTOMER: default for all signups
    - DEALER: allowed to post/manage listings (must have DealerProfile for details)
    - STAFF: internal app staff (moderation/approvals); separate from Django admin is_staff
    """
    class Roles(models.TextChoices):
        CUSTOMER = "CUSTOMER", "Customer"
        DEALER = "DEALER", "Dealer/Seller"
        STAFF = "STAFF", "Staff/Admin"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )

    role = models.CharField(
        max_length=20,
        choices=Roles.choices,
        default=Roles.CUSTOMER,
        db_index=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def is_customer(self) -> bool:
        return self.role == self.Roles.CUSTOMER

    def is_dealer(self) -> bool:
        return self.role == self.Roles.DEALER

    def is_staff_role(self) -> bool:
        return self.role == self.Roles.STAFF

    def __str__(self):
        return f"Profile(user_id={self.user_id}, role={self.role})"


class DealerProfile(models.Model):
    """
    Dealer-specific info. This is NOT created for everyone automatically.
    Create it when a user upgrades to DEALER.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="dealer_profile",
    )

    dealership_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=40, blank=True)
    whatsapp = models.CharField(max_length=40, blank=True)
    email_public = models.EmailField(blank=True)

    city = models.CharField(max_length=80, blank=True)
    region = models.CharField(max_length=80, blank=True)  # e.g., Dar es Salaam / Ilala
    country = models.CharField(max_length=80, default="Tanzania")

    bio = models.TextField(blank=True)
    is_verified = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.dealership_name} (user_id={self.user_id})"


class PasswordResetToken(models.Model):
    id = models.AutoField(primary_key=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_expired(self):
        return self.created_at < timezone.now() - timedelta(hours=1)

    def __str__(self):
        return str(self.token)


# MAKUTANONI_EMAIL_VERIFICATION_MODEL_V1
class EmailVerification(models.Model):
    """
    Email ownership verification.

    Independent of seller verification and administrative
    account suspension.
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="email_verification",
    )

    email = models.EmailField(max_length=254)

    token_digest = models.CharField(
        max_length=64,
        unique=True,
        null=True,
        blank=True,
        editable=False,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    expires_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    verified_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    last_sent_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    send_count = models.PositiveIntegerField(default=0)

    send_window_started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"EmailVerification(user_id={self.user_id})"


# MAKUTANONI_BUSINESS_NOTIFICATION_OUTBOX_V1
class NotificationEvent(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PROCESSING = "PROCESSING", "Processing"
        SENT = "SENT", "Sent"
        FAILED = "FAILED", "Failed"

    event_key = models.CharField(
        max_length=255,
        unique=True,
    )

    event_type = models.CharField(
        max_length=80,
        db_index=True,
    )

    recipient = models.EmailField(
        max_length=254,
    )

    payload = models.JSONField(
        default=dict,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )

    attempts = models.PositiveIntegerField(
        default=0,
    )

    next_attempt_at = models.DateTimeField(
        default=timezone.now,
    )

    locked_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    claim_id = models.UUIDField(
        null=True,
        blank=True,
        editable=False,
    )

    sent_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    last_error = models.CharField(
        max_length=500,
        blank=True,
        default="",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["created_at"]
        indexes = [
            models.Index(
                fields=["status", "next_attempt_at"],
                name="acct_notif_due_idx",
            ),
        ]

    def __str__(self):
        return f"{self.event_type}: {self.status}"


# MAKUTANONI_AUTH_RATE_LIMIT_MODEL_V1
class AuthenticationRateLimit(models.Model):

    key = models.CharField(
        max_length=64,
        primary_key=True,
        editable=False,
    )

    count = models.PositiveIntegerField(
        default=0,
    )

    expires_at = models.DateTimeField(
        db_index=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return "Authentication rate-limit counter"
