from django.db import models
from django.utils import timezone


class Opportunity(models.Model):

    class Sector(models.TextChoices):
        MINERALS = "minerals", "Minerals & Mining"
        ENERGY = "energy", "Energy"
        AGRICULTURE = "agriculture", "Agriculture"
        REAL_ESTATE = "real_estate", "Real Estate Development"
        INDUSTRIAL = "industrial", "Industrial Assets"
        OTHER = "other", "Other"

    class OpportunityType(models.TextChoices):
        INVESTMENT = "investment", "Investment"
        PARTNERSHIP = "partnership", "Partnership"
        SALE = "sale", "Asset / Project Sale"
        JOINT_VENTURE = "joint_venture", "Joint Venture"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        UNDER_REVIEW = "under_review", "Under Review"
        PUBLISHED = "published", "Published"
        CLOSED = "closed", "Closed"
        ARCHIVED = "archived", "Archived"

    class Visibility(models.TextChoices):
        PUBLIC = "public", "Public"
        RESTRICTED = "restricted", "Restricted"
        PRIVATE = "private", "Private"

    reference = models.CharField(
        max_length=50,
        unique=True,
        db_index=True,
    )

    title = models.CharField(max_length=255)

    slug = models.SlugField(
        max_length=255,
        unique=True,
    )

    sector = models.CharField(
        max_length=30,
        choices=Sector.choices,
        default=Sector.MINERALS,
    )

    opportunity_type = models.CharField(
        max_length=30,
        choices=OpportunityType.choices,
        default=OpportunityType.INVESTMENT,
    )

    country = models.CharField(
        max_length=100,
        default="Tanzania",
    )

    region = models.CharField(
        max_length=150,
        blank=True,
    )

    public_summary = models.TextField()

    public_description = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )

    visibility = models.CharField(
        max_length=20,
        choices=Visibility.choices,
        default=Visibility.PRIVATE,
        db_index=True,
    )

    internal_notes = models.TextField(
        blank=True,
        help_text="Internal office notes. Never expose through public APIs.",
    )

    created_at = models.DateTimeField(default=timezone.now)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "visibility"]),
            models.Index(fields=["sector", "status"]),
        ]

    def __str__(self):
        return f"{self.reference} — {self.title}"




class OpportunityPublicationEvent(models.Model):
    class Action(models.TextChoices):
        SUBMITTED = "submitted", "Submitted for Review"
        APPROVED = "approved", "Approved for Publication"
        RETURNED = "returned", "Returned to Draft"

    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.PROTECT,
        related_name="publication_events",
    )

    action = models.CharField(
        max_length=20,
        choices=Action.choices,
    )

    previous_status = models.CharField(max_length=20)
    new_status = models.CharField(max_length=20)

    performed_by = models.ForeignKey(
        "auth.User",
        on_delete=models.PROTECT,
        related_name="opportunity_publication_events",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["opportunity", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.opportunity.reference}: {self.action}"


class OpportunityInquiry(models.Model):

    class Status(models.TextChoices):
        NEW = "new", "New"
        UNDER_REVIEW = "under_review", "Under Review"
        QUALIFIED = "qualified", "Qualified"
        REJECTED = "rejected", "Rejected"
        CLOSED = "closed", "Closed"

    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.PROTECT,
        related_name="investor_inquiries",
    )

    name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    organization = models.CharField(max_length=200, blank=True)

    interest_type = models.CharField(
        max_length=100,
        blank=True,
        help_text="Investor, buyer, joint venture partner, or other interest.",
    )

    message = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )

    internal_notes = models.TextField(
        blank=True,
        help_text="Private office notes. Never expose through public APIs.",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["opportunity", "-created_at"]),
            models.Index(fields=["status", "-created_at"]),
        ]

    def __str__(self):
        return f"Inquiry #{self.pk} — {self.opportunity.reference}"



class InquiryRateLimit(models.Model):
    client_key = models.CharField(max_length=64)
    window_start = models.DateTimeField()
    attempts = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["client_key", "window_start"],
                name="unique_inquiry_rate_window",
            ),
        ]
        indexes = [
            models.Index(fields=["window_start"]),
        ]

    def __str__(self):
        return f"{self.client_key[:12]} — {self.attempts} attempts"
