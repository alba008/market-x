# accounts/signals.py
import logging
from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import UserProfile
from market.utils.emails import send_welcome_email

log = logging.getLogger(__name__)
User = get_user_model()


@receiver(post_save, sender=User)
def ensure_user_profile(sender, instance, created, **kwargs):
    """
    Always ensure a UserProfile exists for every user.
    This gives everyone a role (default CUSTOMER) from day one.
    """
    UserProfile.objects.get_or_create(user=instance)


# MAKUTANONI_VERIFIED_WELCOME_LIFECYCLE_V1
# Welcome notifications belong to successful email
# verification, not initial account creation.
