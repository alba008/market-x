from django.urls import path
from .views import RequestPasswordResetView, ResetPasswordView

urlpatterns = [
    path("request-password-reset/", RequestPasswordResetView.as_view()),
    path("reset-password/", ResetPasswordView.as_view()),
]

# MAKUTANONI_EMAIL_VERIFICATION_ENDPOINTS_V1
from .verification_views import (
    VerifyEmailView,
    ResendVerificationView,
)

urlpatterns += [
    path(
        "verify-email/",
        VerifyEmailView.as_view(),
        name="verify-email",
    ),
    path(
        "resend-verification/",
        ResendVerificationView.as_view(),
        name="resend-verification",
    ),
]
