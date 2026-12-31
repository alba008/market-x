from django.contrib import admin

from .models import Opportunity, OpportunityInquiry


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = (
        "reference",
        "title",
        "sector",
        "opportunity_type",
        "country",
        "region",
        "status",
        "visibility",
        "updated_at",
    )

    list_filter = (
        "sector",
        "opportunity_type",
        "status",
        "visibility",
        "country",
    )

    search_fields = (
        "reference",
        "title",
        "region",
        "public_summary",
    )

    prepopulated_fields = {
        "slug": ("title",),
    }

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    fieldsets = (
        (
            "Opportunity Identity",
            {
                "fields": (
                    "reference",
                    "title",
                    "slug",
                    "sector",
                    "opportunity_type",
                )
            },
        ),
        (
            "Public Information",
            {
                "fields": (
                    "country",
                    "region",
                    "public_summary",
                    "public_description",
                )
            },
        ),
        (
            "Publication Controls",
            {
                "fields": (
                    "status",
                    "visibility",
                )
            },
        ),
        (
            "Private Office",
            {
                "classes": ("collapse",),
                "fields": ("internal_notes",),
            },
        ),
        (
            "Record History",
            {
                "classes": ("collapse",),
                "fields": (
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )



@admin.register(OpportunityInquiry)
class OpportunityInquiryAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "opportunity",
        "name",
        "organization",
        "email",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "name",
        "email",
        "phone",
        "organization",
        "opportunity__reference",
        "opportunity__title",
    )

    readonly_fields = (
        "opportunity",
        "name",
        "email",
        "phone",
        "organization",
        "interest_type",
        "message",
        "created_at",
        "updated_at",
    )

    fieldsets = (
        (
            "Investor Information",
            {
                "fields": (
                    "opportunity",
                    "name",
                    "email",
                    "phone",
                    "organization",
                    "interest_type",
                    "message",
                )
            },
        ),
        (
            "Private Office Review",
            {
                "fields": (
                    "status",
                    "internal_notes",
                )
            },
        ),
        (
            "Record History",
            {
                "classes": ("collapse",),
                "fields": (
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )

    def has_add_permission(self, request):
        return False
