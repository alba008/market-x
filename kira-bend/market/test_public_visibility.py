# MAKUTANONI_PUBLIC_VISIBILITY_TEST_V1

from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model

from accounts.models import DealerProfile
from market.models import Category, Listing, ListingStatus, ModerationStatus
from config.schema import _public_listings_qs, ListingsFilterInput


@override_settings(MARKET_REQUIRE_PLATE_FOR_PUBLISH=False)
class PublicVisibilityTests(TestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(
            username="visibility_test_dealer",
            password="test-password-only",
        )
        dealer = DealerProfile.objects.create(
            user=user,
            dealership_name="Visibility Test Dealer",
        )
        category = Category.objects.create(
            name="Electronics",
            slug="electronics",
        )

        self.listing = Listing.objects.create(
            dealer=dealer,
            category=category,
            title="Visibility Test Product",
            price="150.00",
            status=ListingStatus.PUBLISHED,
            moderation_status=ModerationStatus.PENDING,
        )

    def test_pending_published_listing_is_not_public(self):
        qs = _public_listings_qs(ListingsFilterInput())
        self.assertFalse(qs.filter(pk=self.listing.pk).exists())

    def test_approved_published_listing_is_public(self):
        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.save(update_fields=["moderation_status"])

        qs = _public_listings_qs(ListingsFilterInput())
        self.assertTrue(qs.filter(pk=self.listing.pk).exists())

    def test_rejected_published_listing_is_not_public(self):
        self.listing.moderation_status = ModerationStatus.REJECTED
        self.listing.save(update_fields=["moderation_status"])

        qs = _public_listings_qs(ListingsFilterInput())
        self.assertFalse(qs.filter(pk=self.listing.pk).exists())
