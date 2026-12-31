# MAKUTANONI_PUBLISH_PERMISSION_TEST_V1

from types import SimpleNamespace

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings

from accounts.models import DealerProfile, UserProfile
from config.schema import Mutation
from market.models import (
    Category,
    Listing,
    ListingStatus,
    ModerationStatus,
)


@override_settings(MARKET_REQUIRE_PLATE_FOR_PUBLISH=False)
class PublishPermissionTests(TestCase):

    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="publish_permission_dealer",
            password="test-password-only",
        )

        UserProfile.objects.update_or_create(
            user=self.user,
            defaults={"role": UserProfile.Roles.DEALER},
        )

        self.dealer = DealerProfile.objects.create(
            user=self.user,
            dealership_name="Publish Permission Dealer",
        )

        # Reload to avoid stale cached profile relationships.
        self.user.refresh_from_db()

        self.category = Category.objects.create(
            name="Electronics",
            slug="electronics",
        )

        self.listing = Listing.objects.create(
            dealer=self.dealer,
            category=self.category,
            title="Test Marketplace Item",
            price="250.00",
            status=ListingStatus.DRAFT,
            moderation_status=ModerationStatus.PENDING,
        )

        self.info = SimpleNamespace(
            context=SimpleNamespace(
                request=SimpleNamespace(user=self.user),
            ),
        )

    def test_approved_listing_cannot_be_edited(self):
        from config.schema import UpdateListingInput

        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.save(update_fields=["moderation_status"])

        original_title = self.listing.title

        with self.assertRaisesRegex(
            Exception, "listing is locked for editing"
        ):
            Mutation.update_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
                UpdateListingInput(title="Changed After Approval"),
            )

        self.listing.refresh_from_db()
        self.assertEqual(self.listing.title, original_title)

    def test_dealer_cannot_set_promotional_fields(self):
        from config.schema import UpdateListingInput

        with self.assertRaisesRegex(
            Exception, "promotional fields require management privileges"
        ):
            Mutation.update_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
                UpdateListingInput(
                    is_featured=True,
                    spotlight_pinned=True,
                ),
            )

        self.listing.refresh_from_db()
        self.assertFalse(self.listing.is_featured)
        self.assertFalse(self.listing.spotlight_pinned)

    # MAKUTANONI_GRAPHQL_COVER_EDIT_LOCK_TEST_V1
    def test_approved_listing_cannot_change_cover_image(self):
        from market.models import ListingImage

        import io
        import tempfile

        from django.core.files.base import ContentFile
        from PIL import Image

        with tempfile.TemporaryDirectory() as media_dir:
            with override_settings(MEDIA_ROOT=media_dir):
                buffer = io.BytesIO()
                Image.new("RGB", (120, 120), "white").save(
                    buffer, format="JPEG"
                )
                jpeg_bytes = buffer.getvalue()

                first = ListingImage.objects.create(
                    listing=self.listing,
                    image=ContentFile(jpeg_bytes, name="first.jpg"),
                    is_cover=True,
                    sort_order=0,
                )
                second = ListingImage.objects.create(
                    listing=self.listing,
                    image=ContentFile(jpeg_bytes, name="second.jpg"),
                    is_cover=False,
                    sort_order=1,
                )

        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.save(update_fields=["moderation_status"])

        with self.assertRaisesRegex(
            Exception, "listing is locked for editing"
        ):
            Mutation.set_listing_cover_image(
                Mutation(),
                self.info,
                str(second.pk),
            )

        first.refresh_from_db()
        second.refresh_from_db()

        self.assertTrue(first.is_cover)
        self.assertFalse(second.is_cover)

    # MAKUTANONI_GRAPHQL_DELETE_EDIT_LOCK_TEST_V1
    def test_approved_listing_cannot_delete_image(self):
        import io
        import tempfile

        from django.core.files.base import ContentFile
        from PIL import Image

        from market.models import ListingImage

        with tempfile.TemporaryDirectory() as media_dir:
            with override_settings(MEDIA_ROOT=media_dir):
                buffer = io.BytesIO()
                Image.new("RGB", (120, 120), "white").save(
                    buffer, format="JPEG"
                )

                image = ListingImage.objects.create(
                    listing=self.listing,
                    image=ContentFile(
                        buffer.getvalue(),
                        name="delete-test.jpg",
                    ),
                    sort_order=0,
                )

                self.listing.moderation_status = ModerationStatus.APPROVED
                self.listing.save(update_fields=["moderation_status"])

                with self.assertRaisesRegex(
                    Exception, "listing is locked for editing"
                ):
                    Mutation.delete_listing_image(
                        Mutation(),
                        self.info,
                        str(image.pk),
                    )

                self.assertTrue(
                    ListingImage.objects.filter(pk=image.pk).exists()
                )

    # MAKUTANONI_GRAPHQL_REORDER_EDIT_LOCK_TEST_V1
    def test_approved_listing_cannot_reorder_images(self):
        from market.models import ListingImage

        first = ListingImage.objects.create(
            listing=self.listing,
            sort_order=0,
        )
        second = ListingImage.objects.create(
            listing=self.listing,
            sort_order=1,
        )

        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.save(update_fields=["moderation_status"])

        with self.assertRaisesRegex(
            Exception, "listing is locked for editing"
        ):
            Mutation.reorder_listing_images(
                Mutation(),
                self.info,
                str(self.listing.pk),
                [str(second.pk), str(first.pk)],
            )

        first.refresh_from_db()
        second.refresh_from_db()

        self.assertEqual(first.sort_order, 0)
        self.assertEqual(second.sort_order, 1)

    # MAKUTANONI_GRAPHQL_UPLOAD_EDIT_LOCK_TEST_V1
    def test_approved_listing_cannot_upload_images(self):
        import io
        import tempfile

        from django.core.files.uploadedfile import SimpleUploadedFile
        from PIL import Image

        from market.models import ListingImage

        buffer = io.BytesIO()
        Image.new("RGB", (120, 120), "white").save(
            buffer, format="JPEG"
        )

        uploaded_file = SimpleUploadedFile(
            "approved-upload.jpg",
            buffer.getvalue(),
            content_type="image/jpeg",
        )

        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.save(update_fields=["moderation_status"])

        with tempfile.TemporaryDirectory() as media_dir:
            with override_settings(MEDIA_ROOT=media_dir):
                with self.assertRaisesRegex(
                    Exception, "listing is locked for editing"
                ):
                    Mutation.upload_listing_images(
                        Mutation(),
                        self.info,
                        str(self.listing.pk),
                        [uploaded_file],
                    )

                self.assertEqual(
                    ListingImage.objects.filter(
                        listing=self.listing
                    ).count(),
                    0,
                )

    # MAKUTANONI_ADMIN_SUBMISSION_GUARD_TEST_V1
    def test_admin_cannot_publish_unsubmitted_v2_listing(self):
        from unittest.mock import Mock

        from market.admin import approve_and_publish

        self.assertIsNone(self.listing.submitted_at)
        self.assertEqual(self.listing.status, ListingStatus.DRAFT)

        modeladmin = Mock()
        request = Mock()

        approve_and_publish(
            modeladmin,
            request,
            Listing.objects.filter(pk=self.listing.pk),
        )

        self.listing.refresh_from_db()

        self.assertNotEqual(
            self.listing.status,
            ListingStatus.PUBLISHED,
        )
        self.assertNotEqual(
            self.listing.moderation_status,
            ModerationStatus.APPROVED,
        )

    # MAKUTANONI_ADMIN_APPROVAL_SUBMISSION_TEST_V1
    def test_admin_cannot_approve_unsubmitted_v2_listing(self):
        from unittest.mock import Mock

        from market.admin import approve_selected

        self.assertIsNone(self.listing.submitted_at)
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

        approve_selected(
            Mock(),
            Mock(),
            Listing.objects.filter(pk=self.listing.pk),
        )

        self.listing.refresh_from_db()

        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )
        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )

    # MAKUTANONI_ADMIN_QUICK_EDIT_GUARD_TEST_V1
    def test_v2_admin_does_not_allow_direct_status_quick_edits(self):
        from django.contrib import admin

        from market.admin import ListingAdmin

        listing_admin = ListingAdmin(Listing, admin.site)

        self.assertNotIn(
            "status",
            listing_admin.list_editable,
        )
        self.assertNotIn(
            "moderation_status",
            listing_admin.list_editable,
        )

        self.assertIn(
            "is_featured",
            listing_admin.list_editable,
        )

    # MAKUTANONI_ADMIN_FORM_LIFECYCLE_GUARD_TEST_V1
    def test_v2_admin_change_form_protects_lifecycle_fields(self):
        from django.contrib import admin
        from django.test import RequestFactory

        from market.admin import ListingAdmin

        listing_admin = ListingAdmin(Listing, admin.site)

        request = RequestFactory().get(
            f"/admin/market/listing/{self.listing.pk}/change/"
        )
        request.user = self.user

        form = listing_admin.get_form(
            request,
            obj=self.listing,
        )

        for field in (
            "status",
            "moderation_status",
            "submitted_at",
        ):
            with self.subTest(field=field):
                self.assertNotIn(
                    field,
                    form.base_fields,
                )

        self.assertIn(
            "is_featured",
            form.base_fields,
        )

    # MAKUTANONI_REQUIRED_ATTRIBUTE_SUBMISSION_TEST_V1
    def test_missing_required_category_attribute_blocks_submission(self):
        from market.models import CategoryAttribute, ListingImage

        CategoryAttribute.objects.create(
            category=self.category,
            key="model",
            label="Model",
            is_required=True,
        )

        self.listing.description = "A complete marketplace item description."
        self.listing.save(update_fields=["description"])

        ListingImage.objects.create(
            listing=self.listing,
            image="listings/v2/images/test-item.jpg",
            thumbnail="listings/v2/thumbs/test-item.jpg",
        )

        with self.assertRaisesRegex(
            Exception,
            "required category attribute",
        ):
            Mutation.submit_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
            )

        self.listing.refresh_from_db()
        self.assertIsNone(self.listing.submitted_at)

    # MAKUTANONI_VALID_REQUIRED_ATTRIBUTE_TEST_V1
    def test_valid_required_category_attribute_allows_submission(self):
        from market.models import (
            CategoryAttribute,
            ListingAttributeValue,
            ListingImage,
        )

        attribute = CategoryAttribute.objects.create(
            category=self.category,
            key="model",
            label="Model",
            is_required=True,
        )

        ListingAttributeValue.objects.create(
            listing=self.listing,
            attribute=attribute,
            value="Samsung Galaxy S24",
        )

        self.listing.description = "A complete marketplace item description."
        self.listing.save(update_fields=["description"])

        ListingImage.objects.create(
            listing=self.listing,
            image="listings/v2/images/test-item.jpg",
            thumbnail="listings/v2/thumbs/test-item.jpg",
        )

        Mutation.submit_listing(
            Mutation(),
            self.info,
            str(self.listing.pk),
        )

        self.listing.refresh_from_db()
        self.assertIsNotNone(self.listing.submitted_at)
        self.assertEqual(self.listing.status, ListingStatus.DRAFT)
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

    # MAKUTANONI_EMPTY_REQUIRED_ATTRIBUTE_TEST_V1
    def test_empty_required_category_attribute_blocks_submission(self):
        from market.models import (
            CategoryAttribute,
            ListingAttributeValue,
            ListingImage,
        )

        attribute = CategoryAttribute.objects.create(
            category=self.category,
            key="model",
            label="Model",
            is_required=True,
        )

        self.listing.description = "A complete marketplace item description."
        self.listing.save(update_fields=["description"])

        ListingImage.objects.create(
            listing=self.listing,
            image="listings/v2/images/test-item.jpg",
            thumbnail="listings/v2/thumbs/test-item.jpg",
        )

        for value in ("", "   ", [], {}):
            with self.subTest(value=value):
                ListingAttributeValue.objects.update_or_create(
                    listing=self.listing,
                    attribute=attribute,
                    defaults={"value": value},
                )

                with self.assertRaisesRegex(
                    Exception,
                    "Missing required category attribute",
                ):
                    Mutation.submit_listing(
                        Mutation(),
                        self.info,
                        str(self.listing.pk),
                    )

                self.listing.refresh_from_db()
                self.assertIsNone(self.listing.submitted_at)

    # MAKUTANONI_OPTIONAL_ATTRIBUTE_SUBMISSION_TEST_V1
    def test_missing_optional_category_attribute_allows_submission(self):
        from market.models import CategoryAttribute, ListingImage

        CategoryAttribute.objects.create(
            category=self.category,
            key="color",
            label="Color",
            is_required=False,
        )

        self.listing.description = "A complete marketplace item description."
        self.listing.save(update_fields=["description"])

        ListingImage.objects.create(
            listing=self.listing,
            image="listings/v2/images/test-item.jpg",
            thumbnail="listings/v2/thumbs/test-item.jpg",
        )

        Mutation.submit_listing(
            Mutation(),
            self.info,
            str(self.listing.pk),
        )

        self.listing.refresh_from_db()

        self.assertIsNotNone(self.listing.submitted_at)
        self.assertEqual(self.listing.status, ListingStatus.DRAFT)
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

    # MAKUTANONI_SELLER_SUBMISSION_TEST_V1
    def test_owner_can_submit_draft_for_review(self):
        # MAKUTANONI_IMAGE_READINESS_FIXTURE_V2
        from market.models import ListingImage

        ListingImage.objects.create(
            listing=self.listing,
            image="listings/v2/images/test-item.jpg",
            thumbnail="listings/v2/thumbs/test-item.jpg",
        )

        self.listing.description = "A complete marketplace item description."
        self.listing.save(update_fields=["description"])

        self.assertIsNone(self.listing.submitted_at)

        Mutation.submit_listing(
            Mutation(),
            self.info,
            str(self.listing.pk),
        )

        self.listing.refresh_from_db()

        self.assertIsNotNone(self.listing.submitted_at)
        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

    # MAKUTANONI_REPEAT_SUBMISSION_TEST_V1
    def test_repeated_submission_preserves_original_timestamp(self):
        # MAKUTANONI_IMAGE_READINESS_FIXTURE_V2
        from market.models import ListingImage

        ListingImage.objects.create(
            listing=self.listing,
            image="listings/v2/images/test-item.jpg",
            thumbnail="listings/v2/thumbs/test-item.jpg",
        )

        # MAKUTANONI_REPEAT_SUBMISSION_FIXTURE_V1
        self.listing.description = "A complete marketplace item description."
        self.listing.save(update_fields=["description"])

        Mutation.submit_listing(
            Mutation(),
            self.info,
            str(self.listing.pk),
        )

        self.listing.refresh_from_db()
        first_submitted_at = self.listing.submitted_at

        self.assertIsNotNone(first_submitted_at)

        Mutation.submit_listing(
            Mutation(),
            self.info,
            str(self.listing.pk),
        )

        self.listing.refresh_from_db()

        self.assertEqual(
            self.listing.submitted_at,
            first_submitted_at,
        )
        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

    # MAKUTANONI_CROSS_SELLER_SUBMISSION_TEST_V1
    def test_other_dealer_cannot_submit_listing(self):
        other_user = get_user_model().objects.create_user(
            username="other_submission_dealer",
            password="test-password-only",
        )

        UserProfile.objects.update_or_create(
            user=other_user,
            defaults={"role": UserProfile.Roles.DEALER},
        )

        DealerProfile.objects.create(
            user=other_user,
            dealership_name="Other Submission Dealer",
        )

        other_user.refresh_from_db()

        other_info = SimpleNamespace(
            context=SimpleNamespace(
                request=SimpleNamespace(user=other_user),
            ),
        )

        with self.assertRaisesRegex(
            Exception,
            "Listing not found",
        ):
            Mutation.submit_listing(
                Mutation(),
                other_info,
                str(self.listing.pk),
            )

        self.listing.refresh_from_db()

        self.assertIsNone(self.listing.submitted_at)
        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

    # MAKUTANONI_APPROVED_RESUBMISSION_TEST_V1
    def test_approved_listing_cannot_be_resubmitted(self):
        from django.utils import timezone

        original_submitted_at = timezone.now()

        self.listing.submitted_at = original_submitted_at
        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.save(
            update_fields=["submitted_at", "moderation_status"]
        )

        with self.assertRaisesRegex(
            Exception,
            "not eligible for submission",
        ):
            Mutation.submit_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
            )

        self.listing.refresh_from_db()

        self.assertEqual(
            self.listing.submitted_at,
            original_submitted_at,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.APPROVED,
        )
        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )

    # MAKUTANONI_PUBLISHED_RESUBMISSION_TEST_V1
    def test_published_listing_cannot_be_resubmitted(self):
        from django.utils import timezone

        original_submitted_at = timezone.now()

        self.listing.submitted_at = original_submitted_at
        self.listing.moderation_status = ModerationStatus.APPROVED
        self.listing.status = ListingStatus.PUBLISHED
        self.listing.save(
            update_fields=[
                "submitted_at",
                "moderation_status",
                "status",
            ]
        )

        with self.assertRaisesRegex(
            Exception,
            "not eligible for submission",
        ):
            Mutation.submit_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
            )

        self.listing.refresh_from_db()

        self.assertEqual(
            self.listing.submitted_at,
            original_submitted_at,
        )
        self.assertEqual(
            self.listing.status,
            ListingStatus.PUBLISHED,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.APPROVED,
        )

    # MAKUTANONI_DESCRIPTION_READINESS_TEST_V1
    def test_listing_without_description_cannot_be_submitted(self):
        self.listing.description = "   "
        self.listing.save(update_fields=["description"])

        with self.assertRaisesRegex(
            Exception,
            "description",
        ):
            Mutation.submit_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
            )

        self.listing.refresh_from_db()

        self.assertIsNone(self.listing.submitted_at)
        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

    # MAKUTANONI_IMAGE_READINESS_TEST_V1
    def test_listing_without_images_cannot_be_submitted(self):
        self.listing.description = (
            "A complete marketplace item description."
        )
        self.listing.save(update_fields=["description"])

        self.assertFalse(self.listing.images.exists())

        with self.assertRaisesRegex(
            Exception,
            "[Ii]mage",
        ):
            Mutation.submit_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
            )

        self.listing.refresh_from_db()

        self.assertIsNone(self.listing.submitted_at)
        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )

    def test_pending_dealer_cannot_publish(self):
        with self.assertRaisesRegex(
            Exception, "moderation approval required"
        ):
            Mutation.publish_listing(
                Mutation(),
                self.info,
                str(self.listing.pk),
            )

        self.listing.refresh_from_db()

        self.assertEqual(
            self.listing.status,
            ListingStatus.DRAFT,
        )
        self.assertEqual(
            self.listing.moderation_status,
            ModerationStatus.PENDING,
        )
