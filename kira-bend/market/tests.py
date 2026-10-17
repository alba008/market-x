# MAKUTANONI_IMAGE_RETRY_TEST_V1
import io
import tempfile
import uuid

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, TransactionTestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import DealerProfile, UserProfile
from market.models import Category, Listing, ListingImage


class ListingImageRetryTests(TestCase):
    def setUp(self):
        self.media_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.media_dir.cleanup)

        media_override = override_settings(MEDIA_ROOT=self.media_dir.name)
        media_override.enable()
        self.addCleanup(media_override.disable)

        user_model = get_user_model()
        self.user = user_model.objects.create_user(
            username="image_retry_dealer",
            password="test-password-only",
        )

        UserProfile.objects.update_or_create(
            user=self.user,
            defaults={"role": UserProfile.Roles.DEALER},
        )

        dealer = DealerProfile.objects.create(
            user=self.user,
            dealership_name="Makutanoni Test Dealer",
        )

        category = Category.objects.create(
            name="Electronics",
            slug="electronics",
        )

        self.listing = Listing.objects.create(
            dealer=dealer,
            category=category,
            title="Test Product",
            price="150.00",
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.path = f"/api/listings/{self.listing.pk}/images/"

    def make_image(self):
        buffer = io.BytesIO()
        Image.new("RGB", (120, 120), "white").save(
            buffer, format="JPEG"
        )
        return SimpleUploadedFile(
            "test-product.jpg",
            buffer.getvalue(),
            content_type="image/jpeg",
        )

    # MAKUTANONI_IMAGE_EDIT_LOCK_TEST_V1
    def test_approved_listing_rejects_new_image_upload(self):
        from market.models import ModerationStatus

        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.save(update_fields=["moderation_status"])

        response = self.client.post(
            self.path,
            {
                "image": self.make_image(),
                "sort_order": "0",
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 403, response.data)
        self.assertEqual(
            ListingImage.objects.filter(listing=self.listing).count(),
            0,
        )

    def test_retry_returns_same_image_without_duplicate(self):
        upload_id = str(uuid.uuid4())

        first = self.client.post(
            self.path,
            {
                "image": self.make_image(),
                "upload_id": upload_id,
                "sort_order": "0",
                "is_cover": "true",
            },
            format="multipart",
        )

        self.assertEqual(first.status_code, 201, first.data)
        self.assertFalse(first.data["alreadyUploaded"])

        second = self.client.post(
            self.path,
            {
                "image": self.make_image(),
                "upload_id": upload_id,
                "sort_order": "0",
                "is_cover": "true",
            },
            format="multipart",
        )

        self.assertEqual(second.status_code, 200, second.data)
        self.assertTrue(second.data["alreadyUploaded"])
        self.assertEqual(first.data["id"], second.data["id"])
        self.assertEqual(first.data["uploadId"], second.data["uploadId"])

        self.assertEqual(
            ListingImage.objects.filter(listing=self.listing).count(),
            1,
        )

        listing_response = self.client.get(self.path)
        self.assertEqual(listing_response.status_code, 200)
        self.assertEqual(listing_response.data["count"], 1)
        self.assertEqual(
            listing_response.data["images"][0]["uploadId"],
            upload_id,
        )

    # MAKUTANONI_CROSS_LISTING_UUID_TEST_V1
    def test_upload_id_cannot_be_reused_on_another_listing(self):
        second_listing = Listing.objects.create(
            dealer=self.listing.dealer,
            category=self.listing.category,
            title="Second Test Product",
            price="250.00",
        )

        upload_id = str(uuid.uuid4())

        first = self.client.post(
            self.path,
            {
                "image": self.make_image(),
                "upload_id": upload_id,
                "sort_order": "0",
            },
            format="multipart",
        )

        self.assertEqual(first.status_code, 201, first.data)

        second = self.client.post(
            f"/api/listings/{second_listing.pk}/images/",
            {
                "image": self.make_image(),
                "upload_id": upload_id,
                "sort_order": "0",
            },
            format="multipart",
        )

        self.assertEqual(second.status_code, 409, second.data)
        self.assertEqual(
            ListingImage.objects.filter(upload_id=upload_id).count(),
            1,
        )
        self.assertEqual(
            ListingImage.objects.filter(listing=second_listing).count(),
            0,
        )


# MAKUTANONI_CONCURRENT_UUID_TEST_V1
class ListingImageConcurrencyTests(TransactionTestCase):
    def test_same_uuid_across_listings_concurrently(self):
        from concurrent.futures import ThreadPoolExecutor
        from threading import Barrier
        from django.db import close_old_connections

        with tempfile.TemporaryDirectory() as media_dir:
            with override_settings(MEDIA_ROOT=media_dir):
                user_model = get_user_model()
                user = user_model.objects.create_user(
                    username="concurrent_upload_dealer",
                    password="test-only-password",
                )

                UserProfile.objects.update_or_create(
                    user=user,
                    defaults={"role": UserProfile.Roles.DEALER},
                )

                dealer = DealerProfile.objects.create(
                    user=user,
                    dealership_name="Concurrency Test Dealer",
                )

                category = Category.objects.create(
                    name="Concurrency Electronics",
                    slug="concurrency-electronics",
                )

                listings = [
                    Listing.objects.create(
                        dealer=dealer,
                        category=category,
                        title=f"Concurrent Product {index}",
                        price="100.00",
                    )
                    for index in (1, 2)
                ]

                upload_id = str(uuid.uuid4())
                barrier = Barrier(2, timeout=10)

                def upload(listing_id):
                    close_old_connections()
                    try:
                        client = APIClient()
                        client.force_authenticate(user=user)

                        buffer = io.BytesIO()
                        Image.new("RGB", (120, 120), "white").save(
                            buffer, format="JPEG"
                        )

                        image = SimpleUploadedFile(
                            "concurrent.jpg",
                            buffer.getvalue(),
                            content_type="image/jpeg",
                        )

                        barrier.wait()

                        response = client.post(
                            f"/api/listings/{listing_id}/images/",
                            {
                                "image": image,
                                "upload_id": upload_id,
                                "sort_order": "0",
                            },
                            format="multipart",
                        )

                        return response.status_code, response.data
                    finally:
                        close_old_connections()

                with ThreadPoolExecutor(max_workers=2) as executor:
                    futures = [
                        executor.submit(upload, listing.pk)
                        for listing in listings
                    ]
                    results = [future.result(timeout=30) for future in futures]

                statuses = sorted(code for code, _ in results)

                self.assertEqual(statuses, [201, 409], results)
                self.assertEqual(
                    ListingImage.objects.filter(upload_id=upload_id).count(),
                    1,
                )
