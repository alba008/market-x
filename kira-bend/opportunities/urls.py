from django.urls import path
from .management_views import management_identity, management_overview, management_inquiries, management_opportunities, management_opportunity_detail, management_opportunity_workflow

from .views import (
    public_opportunities,
    opportunity_csrf_token,
    public_opportunity_detail,
    submit_opportunity_inquiry,
)

urlpatterns = [
    path("management/me/", management_identity, name="management_identity"),
    path("management/overview/", management_overview, name="management_overview"),
    path("management/inquiries/", management_inquiries, name="management_inquiries"),
    path("management/opportunities/", management_opportunities, name="management_opportunities"),
    path(
        "management/opportunities/<int:opportunity_id>/",
        management_opportunity_detail,
        name="management_opportunity_detail",
    ),
    path(
        "management/opportunities/<int:opportunity_id>/workflow/",
        management_opportunity_workflow,
        name="management_opportunity_workflow",
    ),
    path("csrf/", opportunity_csrf_token, name="opportunity_csrf_token"),
    path(
        "",
        public_opportunities,
        name="public_opportunities",
    ),
    path(
        "<slug:slug>/inquire/",
        submit_opportunity_inquiry,
        name="opportunity_inquire",
    ),
    path(
        "<slug:slug>/",
        public_opportunity_detail,
        name="public_opportunity_detail",
    ),
]
