# MAKUTANONI_ACCOUNT_AUTHENTICATION_SERVICE_V1

from django.contrib.auth import (
    authenticate,
    get_user_model,
)
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.db.models.functions import Lower, Trim

from accounts.services.email_verification import (
    normalize_email,
    is_email_verified,
)


class AccountAuthenticationError(Exception):
    pass


def find_users_by_email(email):
    User = get_user_model()

    return User.objects.annotate(
        normalized_email=Lower(Trim("email"))
    ).filter(
        normalized_email=normalize_email(email)
    )


# MAKUTANONI_PASSWORDLESS_REGISTRATION_V1
def register_account(username, email):
    User = get_user_model()

    username = (username or "").strip()
    email = normalize_email(email)

    if not 3 <= len(username) <= 150:
        raise AccountAuthenticationError(
            "Username must contain 3 to 150 characters."
        )

    if not email or len(email) > 254:
        raise AccountAuthenticationError(
            "Enter a valid email address."
        )

    try:
        validate_email(email)

        User._meta.get_field("username").run_validators(
            username
        )

    except ValidationError as exc:
        raise AccountAuthenticationError(
            " ".join(exc.messages)
        ) from None

    try:
        with transaction.atomic():

            if find_users_by_email(email).exists():
                raise AccountAuthenticationError(
                    "Unable to register with these details."
                )

            if User.objects.filter(
                username=username
            ).exists():
                raise AccountAuthenticationError(
                    "Unable to register with these details."
                )

            # Credentials are established only after
            # successful proof of email ownership.
            user = User.objects.create_user(
                username=username,
                email=email,
                password=None,
            )

            if user.has_usable_password():
                raise RuntimeError(
                    "Pending account has usable credentials."
                )

            return user

    except IntegrityError:
        raise AccountAuthenticationError(
            "Unable to register with these details."
        ) from None


def authenticate_verified_account(
    email,
    password,
    request=None,
):
    User = get_user_model()

    email = normalize_email(email)

    invalid_credentials = (
        "Invalid email or password."
    )

    try:
        validate_email(email)
    except ValidationError:
        User().set_password(password)

        raise AccountAuthenticationError(
            invalid_credentials
        ) from None

    matches = list(
        find_users_by_email(email)[:2]
    )

    if len(matches) != 1:
        # Perform password hashing even when no
        # matching account exists.
        User().set_password(password)

        raise AccountAuthenticationError(
            invalid_credentials
        )

    candidate = matches[0]

    user = authenticate(
        request=request,
        username=candidate.get_username(),
        password=password,
    )

    if (
        user is None
        or not user.is_active
        or user.pk != candidate.pk
        or normalize_email(user.email) != email
    ):
        raise AccountAuthenticationError(
            invalid_credentials
        )

    if not is_email_verified(user):
        raise AccountAuthenticationError(
            "Please verify your email before signing in."
        )

    return user

