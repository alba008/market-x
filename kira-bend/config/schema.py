# MAKUTANONI_PUBLIC_VISIBILITY_V1
import datetime
import hashlib
from typing import Optional, List

import strawberry
import strawberry_django
from strawberry.types import Info
from strawberry.file_uploads import Upload

from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from django.db.models import Q, F, Sum, Count
from django.utils import timezone

from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import DealerProfile, UserProfile
from leads.models import InquiryLead
from market.models import (
    Category,
    Listing,
    ListingImage,
    CategoryAttribute,
    ListingAttributeValue,
    FavoriteV2 as Favorite,  # ✅ unify favorites to ONE table
    ListingStatus,
    Currency,
    FuelType,
    Transmission,
    ModerationStatus,
)

# =====================================================
# Helpers
# =====================================================

def _abs_url(info: Info, maybe_url: Optional[str]) -> Optional[str]:
    """Return absolute URL for a media file URL."""
    if not maybe_url:
        return None
    try:
        req = info.context.request
        if maybe_url.startswith("http://") or maybe_url.startswith("https://"):
            return maybe_url
        return req.build_absolute_uri(maybe_url)
    except Exception:
        return maybe_url


def require_user(info: Info):
    user = info.context.request.user
    if not user or not user.is_authenticated:
        raise Exception("Authentication required.")
    from accounts.authentication import require_verified_account
    return require_verified_account(user)


def _get_profile(user) -> Optional[UserProfile]:
    return getattr(user, "profile", None)


def require_profile(user) -> UserProfile:
    prof = _get_profile(user)
    if prof:
        return prof
    prof, _ = UserProfile.objects.get_or_create(user=user)
    return prof


def get_dealer_profile_or_none(user):
    return getattr(user, "dealer_profile", None)


def require_staff(info: Info) -> UserProfile:
    user = require_user(info)
    prof = require_profile(user)
    if prof.role == UserProfile.Roles.STAFF or user.is_staff or user.is_superuser:
        return prof
    raise Exception("Staff access required.")


def require_dealer(info: Info) -> DealerProfile:
    user = require_user(info)
    prof = require_profile(user)

    is_allowed = (
        prof.role in (UserProfile.Roles.DEALER, UserProfile.Roles.STAFF)
        or user.is_staff
        or user.is_superuser
    )
    if not is_allowed:
        raise Exception("Dealer access required.")

    dealer = get_dealer_profile_or_none(user)
    if not dealer:
        raise Exception("Dealer profile not found. Create it first.")
    return dealer


def _daily_featured_pick_id(featured_ids: list[int], day: datetime.date) -> Optional[int]:
    """
    Deterministic daily pick: same day -> same listing, changes next day.
    Uses SHA256(day) modulo number of featured IDs.
    """
    if not featured_ids:
        return None
    seed = day.isoformat().encode("utf-8")
    h = hashlib.sha256(seed).hexdigest()
    idx = int(h[:8], 16) % len(featured_ids)
    return featured_ids[idx]


# =====================================================
# Meta (Enums -> Dropdown Options)
# =====================================================

@strawberry.type
class Option:
    value: str
    label: str


@strawberry.type
class MarketMeta:
    currencies: list[Option]
    fuel_types: list[Option]
    transmissions: list[Option]
    listing_statuses: list[Option]
    moderation_statuses: list[Option]


def _choices_to_options(choices) -> list[Option]:
    return [Option(value=v, label=l) for v, l in choices]


# =====================================================
# Auth Types
# =====================================================

@strawberry_django.type(get_user_model())
class UserType:
    id: strawberry.auto
    username: strawberry.auto
    email: strawberry.auto

    @strawberry.field
    def role(self) -> str:
        prof = getattr(self, "profile", None)
        return getattr(prof, "role", UserProfile.Roles.CUSTOMER)

    @strawberry.field
    def is_staff(self) -> bool:
        return bool(getattr(self, "is_staff", False))

    @strawberry.field
    def is_superuser(self) -> bool:
        return bool(getattr(self, "is_superuser", False))


@strawberry.type
class AuthTokens:
    access: str
    refresh: str


@strawberry.type
class AuthPayload:
    user: UserType
    tokens: AuthTokens


# MAKUTANONI_VERIFIED_AUTH_API_V1
@strawberry.type
class RegistrationPayload:
    verification_required: bool
    message: str



# =====================================================
# Pagination
# =====================================================

@strawberry.input
class PaginationInput:
    limit: int = 24
    offset: int = 0


@strawberry.type
class PageInfo:
    limit: int
    offset: int
    has_next: bool
    has_prev: bool


# =====================================================
# Dealer
# =====================================================

@strawberry_django.type(DealerProfile)
class DealerType:
    id: strawberry.auto
    dealership_name: strawberry.auto
    phone: strawberry.auto
    whatsapp: strawberry.auto
    email_public: strawberry.auto
    city: strawberry.auto
    region: strawberry.auto
    country: strawberry.auto
    bio: strawberry.auto
    is_verified: strawberry.auto
    created_at: strawberry.auto
    updated_at: strawberry.auto


@strawberry.input
class DealerProfileInput:
    dealership_name: str
    phone: str = ""
    whatsapp: str = ""
    email_public: str = ""
    city: str = ""
    region: str = ""
    country: str = "Tanzania"
    bio: str = ""


# =====================================================
# Category + Attributes
# =====================================================

@strawberry_django.type(Category)
class CategoryType:
    id: strawberry.auto
    name: strawberry.auto
    slug: strawberry.auto
    created_at: strawberry.auto

    @strawberry.field
    def representative_image_url(self, info: Info) -> Optional[str]:
        image = (
            ListingImage.objects
            .filter(
                listing__category_id=self.id,
                listing__status=ListingStatus.PUBLISHED,
                listing__moderation_status=ModerationStatus.APPROVED,
            )
            .exclude(image="")
            .order_by(
                "-listing__is_featured",
                "-is_cover",
                "sort_order",
                "-listing__created_at",
                "id",
            )
            .first()
        )

        if not image:
            return None

        try:
            return _abs_url(info, (image.thumbnail or image.image).url)
        except (ValueError, OSError):
            return None


@strawberry_django.type(CategoryAttribute)
class CategoryAttributeType:
    id: strawberry.auto
    key: strawberry.auto
    label: strawberry.auto
    data_type: strawberry.auto
    is_filterable: strawberry.auto
    is_required: strawberry.auto
    choices: strawberry.auto
    sort_order: strawberry.auto
    category: CategoryType


@strawberry_django.type(ListingAttributeValue)
class ListingAttributeValueType:
    id: strawberry.auto
    value: strawberry.auto
    attribute: CategoryAttributeType


@strawberry.input
class AttributeFilterKVInput:
    key: str
    value: str


@strawberry.input
class AttributeKVInput:
    key: str
    value: strawberry.scalars.JSON


# =====================================================
# Listing Images
# =====================================================

@strawberry_django.type(ListingImage)
class ListingImageType:
    id: strawberry.auto
    is_cover: strawberry.auto
    sort_order: strawberry.auto
    created_at: strawberry.auto

    image: strawberry.auto
    thumbnail: strawberry.auto

    @strawberry.field
    def image_url(self, info: Info) -> Optional[str]:
        try:
            return _abs_url(info, self.image.url)
        except Exception:
            return None

    @strawberry.field
    def thumbnail_url(self, info: Info) -> Optional[str]:
        """
        ✅ fallback to image_url if thumbnail missing
        """
        try:
            thumb = getattr(self, "thumbnail", None)
            if thumb and getattr(thumb, "url", None):
                return _abs_url(info, thumb.url)
        except Exception:
            pass
        try:
            return _abs_url(info, self.image.url)
        except Exception:
            return None


# =====================================================
# Listing
# =====================================================

@strawberry_django.type(Listing)
class ListingType:
    id: strawberry.auto
    title: strawberry.auto
    slug: strawberry.auto
    price: strawberry.auto
    currency: strawberry.auto

    city: strawberry.auto
    region: strawberry.auto
    country: strawberry.auto

    description: strawberry.auto
    status: strawberry.auto

    # MAKUTANONI_SELLER_MODERATION_FIELDS_V1
    moderation_status: strawberry.auto
    submitted_at: strawberry.auto
    is_featured: strawberry.auto
    views_count: strawberry.auto

    # ✅ Listing of the Day fields
    spotlight_date: strawberry.auto
    spotlight_pinned: strawberry.auto

    created_at: strawberry.auto
    updated_at: strawberry.auto

    dealer: DealerType
    category: CategoryType
    images: list[ListingImageType]
    attribute_values: list[ListingAttributeValueType]

    @strawberry.field
    def is_favorited(self, info: Info) -> bool:
        user = info.context.request.user
        if not user or not user.is_authenticated:
            return False
        return Favorite.objects.filter(user=user, listing_id=self.id).exists()


@strawberry.type
class ListingsPage:
    total_count: int
    page_info: PageInfo
    results: list[ListingType]


# ✅ NEW: totals for advertiser-friendly stats
@strawberry.type
class CategoryViewsTotal:
    category_id: strawberry.ID
    name: str
    slug: str
    listings_count: int
    total_views: int


# =====================================================
# Public Filters (Unified)
# =====================================================

@strawberry.input
class ListingsFilterInput:
    q: Optional[str] = None
    category_slug: Optional[str] = None

    price_min: Optional[float] = None
    price_max: Optional[float] = None

    country: Optional[str] = None
    region: Optional[str] = None
    city: Optional[str] = None

    featured_only: Optional[bool] = None
    attributes: Optional[list[AttributeFilterKVInput]] = None


def _public_listings_qs(filters: ListingsFilterInput):
    qs = (
        Listing.objects.select_related("dealer", "category")
        .prefetch_related("images", "attribute_values__attribute")
        .filter(status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED)
    )

    if filters.featured_only is True:
        qs = qs.filter(is_featured=True)

    if filters.category_slug:
        qs = qs.filter(category__slug=filters.category_slug)

    if filters.q:
        q = filters.q.strip()
        qs = qs.filter(
            Q(title__icontains=q)
            | Q(description__icontains=q)
            | Q(city__icontains=q)
            | Q(region__icontains=q)
            | Q(country__icontains=q)
        )

    if filters.price_min is not None:
        qs = qs.filter(price__gte=filters.price_min)
    if filters.price_max is not None:
        qs = qs.filter(price__lte=filters.price_max)

    if filters.country:
        qs = qs.filter(country__iexact=filters.country)
    if filters.region:
        qs = qs.filter(region__iexact=filters.region)
    if filters.city:
        qs = qs.filter(city__iexact=filters.city)

    if filters.attributes:
        for kv in filters.attributes:
            key = (kv.key or "").strip()
            raw = (kv.value or "").strip()
            if not key:
                continue
            qs = qs.filter(
                attribute_values__attribute__key=key,
                attribute_values__value__icontains=str(raw),
            )

    return qs.order_by("-is_featured", "-created_at").distinct()


def _upsert_listing_attributes(listing: Listing, attrs: list[AttributeKVInput]):
    if not attrs:
        return

    allowed = {a.key: a for a in CategoryAttribute.objects.filter(category=listing.category)}

    for kv in attrs:
        key = (kv.key or "").strip()
        if not key or key not in allowed:
            continue
        ListingAttributeValue.objects.update_or_create(
            listing=listing,
            attribute=allowed[key],
            defaults={"value": kv.value},
        )


# MAKUTANONI_GRAPHQL_IMAGE_EDIT_GUARD_V1
def require_editable_listing_images(listing: Listing) -> None:
    """Reject seller image changes after submission or moderation."""
    if (
        listing.status != ListingStatus.DRAFT
        or listing.moderation_status != ModerationStatus.PENDING
        or listing.submitted_at is not None
    ):
        raise Exception("listing is locked for editing")


# =====================================================
# Listing Inputs (Unified)
# =====================================================

@strawberry.input
class CreateListingInput:
    category_slug: str
    title: str
    price: float
    currency: str = "USD"
    city: str = ""
    region: str = ""
    country: str = "Tanzania"
    description: str = ""
    attributes: Optional[list[AttributeKVInput]] = None


@strawberry.input
class UpdateListingInput:
    title: Optional[str] = None
    price: Optional[float] = None
    currency: Optional[str] = None
    city: Optional[str] = None
    region: Optional[str] = None
    country: Optional[str] = None
    description: Optional[str] = None
    is_featured: Optional[bool] = None
    spotlight_date: Optional[datetime.date] = None
    spotlight_pinned: Optional[bool] = None
    attributes: Optional[list[AttributeKVInput]] = None


# =====================================================
# Leads
# =====================================================

@strawberry_django.type(InquiryLead)
class InquiryLeadType:
    id: strawberry.auto
    name: strawberry.auto
    phone: strawberry.auto
    email: strawberry.auto
    message: strawberry.auto
    source: strawberry.auto
    created_at: strawberry.auto

    is_read: strawberry.auto
    read_at: strawberry.auto

    listing: ListingType
    dealer: DealerType


@strawberry.input
class CreateInquiryInput:
    name: str
    phone: str = ""
    email: str = ""
    message: str = ""
    source: str = "web"


# =====================================================
# Query
# =====================================================

# MAKUTANONI_HERO_CMS_V1
from market.models import HeroSlide


@strawberry.type
class HeroSlideType:
    id: strawberry.ID
    image_url: str
    title: str
    subtitle: str
    sort_order: int



# MAKUTANONI_HOMEPAGE_INVENTORY_V1
@strawberry.type
class HomepageInventory:
    featured: list[ListingType]
    recent: list[ListingType]
    discover: list[ListingType]


# MAKUTANONI_HOMEPAGE_CATEGORY_IMAGES_V1
@strawberry.type
class HomepageCategoryImagePool:
    category_slug: str
    image_urls: list[str]


@strawberry.type
class Query:
    @strawberry.field
    def hero_slides(self, info: Info) -> list[HeroSlideType]:
        return [
            HeroSlideType(
                id=str(slide.pk),
                image_url=_abs_url(info, slide.image.url) or slide.image.url,
                title=slide.title,
                subtitle=slide.subtitle,
                sort_order=slide.sort_order,
            )
            for slide in HeroSlide.objects.filter(
                is_active=True
            ).exclude(image="").order_by("sort_order", "id")
        ]

    @strawberry.field
    def me(self, info: Info) -> Optional[UserType]:
        user = info.context.request.user
        if not user or not user.is_authenticated:
            return None
        require_profile(user)
        return user

    @strawberry.field
    def market_meta(self) -> MarketMeta:
        return MarketMeta(
            currencies=_choices_to_options(Currency.choices),
            fuel_types=_choices_to_options(FuelType.choices),
            transmissions=_choices_to_options(Transmission.choices),
            listing_statuses=_choices_to_options(ListingStatus.choices),
            moderation_statuses=_choices_to_options(ModerationStatus.choices),
        )

    # ---------- Public ----------
    # MAKUTANONI_CATEGORY_POOL_OPTIMIZED_V1
    @strawberry.field
    def homepage_category_images(
        self, info: Info
    ) -> list[HomepageCategoryImagePool]:
        from django.db.models import OuterRef, Subquery, Window
        from django.db.models.functions import RowNumber

        cover_image = (
            ListingImage.objects
            .filter(listing_id=OuterRef("pk"))
            .exclude(image="")
            .order_by("-is_cover", "sort_order", "id")
        )

        rows = list(
            Listing.objects
            .filter(
                category__is_active=True,
                status=ListingStatus.PUBLISHED,
                moderation_status=ModerationStatus.APPROVED,
            )
            .annotate(
                homepage_image_id=Subquery(
                    cover_image.values("pk")[:1]
                )
            )
            .filter(homepage_image_id__isnull=False)
            .annotate(
                category_rank=Window(
                    expression=RowNumber(),
                    partition_by=[F("category_id")],
                    order_by=[
                        F("created_at").desc(),
                        F("pk").desc(),
                    ],
                )
            )
            .filter(category_rank__lte=8)
            .order_by("category_id", "category_rank")
            .values_list(
                "category__slug",
                "homepage_image_id",
            )
        )

        image_ids = [image_id for _, image_id in rows]

        if not image_ids:
            return []

        images = (
            ListingImage.objects
            .filter(
                pk__in=image_ids,
                listing__category__is_active=True,
                listing__status=ListingStatus.PUBLISHED,
                listing__moderation_status=ModerationStatus.APPROVED,
            )
            .exclude(image="")
            .select_related("listing__category")
            .in_bulk()
        )

        pools = {}

        for slug, image_id in rows:
            image = images.get(image_id)

            if not image:
                continue

            if image.listing.category.slug != slug:
                continue

            try:
                url = _abs_url(
                    info,
                    (image.thumbnail or image.image).url,
                )
            except (ValueError, OSError):
                continue

            if not url:
                continue

            urls = pools.setdefault(slug, [])

            if url not in urls and len(urls) < 8:
                urls.append(url)

        return [
            HomepageCategoryImagePool(
                category_slug=slug,
                image_urls=urls,
            )
            for slug, urls in pools.items()
            if urls
        ]

    @strawberry.field
    def categories(self) -> list[CategoryType]:
        return list(Category.objects.all().order_by("name"))

    @strawberry.field
    def category(self, slug: str) -> Optional[CategoryType]:
        return Category.objects.filter(slug=slug).first()

    @strawberry.field
    def category_attributes(self, category_slug: str) -> list[CategoryAttributeType]:
        return list(
            CategoryAttribute.objects.select_related("category")
            .filter(category__slug=category_slug)
            .order_by("sort_order", "id")
        )

    @strawberry.field
    def listings(
        self,
        filters: Optional[ListingsFilterInput] = None,
        pagination: Optional[PaginationInput] = None,
    ) -> list[ListingType]:
        filters = filters or ListingsFilterInput()
        pagination = pagination or PaginationInput()
        qs = _public_listings_qs(filters)
        return list(qs[pagination.offset : pagination.offset + pagination.limit])


    @strawberry.field
    def homepage_inventory(
        self,
        filters: Optional[ListingsFilterInput] = None,
    ) -> HomepageInventory:
        import random

        filters = filters or ListingsFilterInput()
        base = _public_listings_qs(filters)

        rows = list(
            base.order_by("-created_at", "-pk")
            .values_list("pk", "is_featured")
        )

        all_ids = [pk for pk, _ in rows]
        featured_pool = [pk for pk, featured in rows if featured]

        rng = random.SystemRandom()

        def pick(pool, count):
            return rng.sample(pool, min(count, len(pool)))

        # LIFO: newest inventory first
        recent_ids = all_ids[:8]
        used = set(recent_ids)

        # Featured: rotate across eligible featured inventory
        featured_ids = pick(
            [pk for pk in featured_pool if pk not in used],
            8,
        )

        used.update(featured_ids)

        # Fill featured positions if inventory overlaps
        if len(featured_ids) < 8:
            featured_ids += pick(
                [pk for pk in featured_pool
                 if pk not in featured_ids],
                8 - len(featured_ids),
            )

        used.update(featured_ids)

        # Discover: mix older, newer and random inventory
        remaining = [
            pk for pk in all_ids if pk not in used
        ]

        midpoint = (len(remaining) + 1) // 2

        newer_pool = remaining[:midpoint]
        older_pool = remaining[midpoint:]

        discover_ids = pick(older_pool, 3)
        discover_ids += pick(newer_pool, 2)

        discover_ids += pick(
            [pk for pk in remaining
             if pk not in discover_ids],
            8 - len(discover_ids),
        )

        rng.shuffle(discover_ids)

        selected_ids = set(
            featured_ids + recent_ids + discover_ids
        )

        objects = {
            obj.pk: obj
            for obj in base.filter(pk__in=selected_ids)
        }

        def hydrate(ids):
            return [
                objects[pk] for pk in ids
                if pk in objects
            ]

        return HomepageInventory(
            featured=hydrate(featured_ids),
            recent=hydrate(recent_ids),
            discover=hydrate(discover_ids),
        )

    @strawberry.field
    def listings_page(
        self,
        filters: Optional[ListingsFilterInput] = None,
        pagination: Optional[PaginationInput] = None,
    ) -> ListingsPage:
        filters = filters or ListingsFilterInput()
        pagination = pagination or PaginationInput()

        qs = _public_listings_qs(filters)
        total = qs.count()
        start = pagination.offset
        end = pagination.offset + pagination.limit
        results = list(qs[start:end])

        return ListingsPage(
            total_count=total,
            page_info=PageInfo(
                limit=pagination.limit,
                offset=pagination.offset,
                has_prev=pagination.offset > 0,
                has_next=end < total,
            ),
            results=results,
        )

    # MAKUTANONI_PUBLIC_SELLER_INVENTORY_V1
    @strawberry.field
    def more_from_seller(
        self, listing_id: strawberry.ID
    ) -> list[ListingType]:
        """Return up to five other public assets from the same seller."""

        raw_id = str(listing_id)

        if (
            not raw_id.isascii()
            or not raw_id.isdecimal()
            or len(raw_id) > 19
        ):
            return []

        pk = int(raw_id)

        if pk < 1 or pk > 9223372036854775807:
            return []

        base = _public_listings_qs(ListingsFilterInput())

        seller_id = (
            base.filter(pk=pk)
            .order_by()
            .values_list("dealer_id", flat=True)
            .first()
        )

        if seller_id is None:
            return []

        return list(
            base.filter(dealer_id=seller_id)
            .exclude(pk=pk)
            .order_by("-created_at", "-pk")[:5]
        )

    @strawberry.field
    def listing(self, listing_id: strawberry.ID) -> Optional[ListingType]:
        return (
            Listing.objects.select_related("dealer", "category")
            .prefetch_related("images", "attribute_values__attribute")
            .filter(id=listing_id, status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED)
            .first()
        )

    @strawberry.field
    def listing_by_slug(self, slug: str) -> Optional[ListingType]:
        return (
            Listing.objects.select_related("dealer", "category")
            .prefetch_related("images", "attribute_values__attribute")
            .filter(slug=slug, status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED)
            .first()
        )

    # ✅ NEW: totals per category
    @strawberry.field
    def category_views_totals(self, info: Info, limit: int = 20) -> list[CategoryViewsTotal]:
        rows = (
            Listing.objects.filter(status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED)
            .values("category_id", "category__name", "category__slug")
            .annotate(
                listings_count=Count("id"),
                total_views=Sum("views_count"),
            )
            .order_by("-total_views")[:limit]
        )

        out: list[CategoryViewsTotal] = []
        for r in rows:
            out.append(
                CategoryViewsTotal(
                    category_id=str(r["category_id"]),
                    name=str(r["category__name"] or ""),
                    slug=str(r["category__slug"] or ""),
                    listings_count=int(r["listings_count"] or 0),
                    total_views=int(r["total_views"] or 0),
                )
            )
        return out

    # ✅ NEW: trending listings
    @strawberry.field
    def trending_listings(self, info: Info, limit: int = 12) -> list[ListingType]:
        return list(
            Listing.objects.select_related("dealer", "category")
            .prefetch_related("images", "attribute_values__attribute")
            .filter(status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED)
            .order_by("-views_count", "-created_at")[:limit]
        )

    # ✅ Listing of the Day
    @strawberry.field
    def listing_of_day(self, info: Info) -> Optional[ListingType]:
        today = timezone.localdate()

        base_qs = (
            Listing.objects.select_related("dealer", "category")
            .prefetch_related("images", "attribute_values__attribute")
            .filter(status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED, is_featured=True)
        )

        forced = base_qs.filter(spotlight_date=today).order_by("-updated_at", "-created_at").first()
        if forced:
            return forced

        pinned = base_qs.filter(spotlight_pinned=True).order_by("-updated_at", "-created_at").first()
        if pinned:
            return pinned

        ids = list(base_qs.order_by("id").values_list("id", flat=True))
        picked_id = _daily_featured_pick_id(ids, today)
        if not picked_id:
            return None

        return base_qs.filter(id=picked_id).first()

    # ---------- Private ----------
    @strawberry.field
    def my_dealer_profile(self, info: Info) -> Optional[DealerType]:
        user = require_user(info)
        require_profile(user)
        return DealerProfile.objects.filter(user=user).first()

    @strawberry.field
    def my_listings(self, info: Info, pagination: Optional[PaginationInput] = None) -> list[ListingType]:
        dealer = require_dealer(info)
        pagination = pagination or PaginationInput()
        qs = (
            Listing.objects.select_related("dealer", "category")
            .prefetch_related("images", "attribute_values__attribute")
            .filter(dealer=dealer)
            .order_by("-created_at")
        )
        return list(qs[pagination.offset : pagination.offset + pagination.limit])

    @strawberry.field
    def my_listing(self, info: Info, listing_id: strawberry.ID) -> Optional[ListingType]:
        dealer = require_dealer(info)
        return (
            Listing.objects.select_related("dealer", "category")
            .prefetch_related("images", "attribute_values__attribute")
            .filter(dealer=dealer, id=listing_id)
            .first()
        )

    @strawberry.field
    def my_leads(self, info: Info, pagination: Optional[PaginationInput] = None) -> list[InquiryLeadType]:
        dealer = require_dealer(info)
        pagination = pagination or PaginationInput()
        qs = (
            InquiryLead.objects.select_related("dealer", "listing")
            .filter(dealer=dealer)
            .order_by("-created_at")
        )
        return list(qs[pagination.offset : pagination.offset + pagination.limit])

    @strawberry.field
    def unread_leads_count(self, info: Info) -> int:
        user = require_user(info)
        prof = require_profile(user)

        is_allowed = (
            prof.role in (UserProfile.Roles.DEALER, UserProfile.Roles.STAFF)
            or user.is_staff
            or user.is_superuser
        )
        if not is_allowed:
            raise Exception("Dealer access required.")

        dealer = get_dealer_profile_or_none(user)
        if dealer is None:
            return 0

        return InquiryLead.objects.filter(
            dealer=dealer,
            is_read=False,
        ).count()

    @strawberry.field
    def my_favorites(self, info: Info, pagination: Optional[PaginationInput] = None) -> list[ListingType]:
        user = require_user(info)
        require_profile(user)
        pagination = pagination or PaginationInput()

        favs = (
            Favorite.objects.filter(user=user)
            .select_related("listing__dealer", "listing__category")
            .prefetch_related("listing__images", "listing__attribute_values__attribute")
            .order_by("-created_at")
        )
        return [f.listing for f in favs[pagination.offset : pagination.offset + pagination.limit]]


# =====================================================
# Mutations
# =====================================================

@strawberry.type
class Mutation:
    # ---------- Auth ----------
    @strawberry.mutation
    # MAKUTANONI_PASSWORDLESS_REGISTRATION_V1
    def register(
        self,
        info: Info,
        username: str,
        email: str,
    ) -> RegistrationPayload:
        from accounts.services.auth_guards import guard_graphql

        guard_graphql(info, "register", email=email)

        import logging

        from django.db import transaction

        from accounts.services.authentication import (
            AccountAuthenticationError,
            register_account,
        )
        from accounts.services.email_verification import (
            send_verification_email,
        )

        try:
            user = register_account(
                username=username,
                email=email,
            )

        except AccountAuthenticationError as exc:
            raise Exception(str(exc)) from None

        def deliver_verification():
            try:
                send_verification_email(user.pk)
            except Exception:
                logging.getLogger(__name__).warning(
                    "Registration verification delivery failed "
                    "for user_id=%s",
                    user.pk,
                )

        transaction.on_commit(deliver_verification)

        return RegistrationPayload(
            verification_required=True,
            message=(
                "Account created. Check your email to verify "
                "your account. If the message does not arrive, "
                "request another verification email."
            ),
        )

    @strawberry.mutation
    def login(
        self,
        info: Info,
        email: str,
        password: str,
    ) -> AuthPayload:
        from accounts.services.auth_guards import guard_graphql

        guard_graphql(info, "login", email=email)

        from accounts.services.authentication import (
            AccountAuthenticationError,
            authenticate_verified_account,
        )

        try:
            user = authenticate_verified_account(
                email=email,
                password=password,
            )

        except AccountAuthenticationError as exc:
            raise Exception(str(exc)) from None

        require_profile(user)

        refresh = RefreshToken.for_user(user)

        return AuthPayload(
            user=user,
            tokens=AuthTokens(
                access=str(refresh.access_token),
                refresh=str(refresh),
            ),
        )

    # MAKUTANONI_SECURE_SESSION_MUTATIONS_V1
    @strawberry.mutation
    # MAKUTANONI_VERIFIED_REFRESH_V1
    def refresh_token(self, info: Info, refresh: str) -> AuthTokens:
        from accounts.services.auth_guards import guard_graphql

        guard_graphql(info, "refresh")

        from accounts.services.sessions import (
            refresh_verified_session,
        )
        from rest_framework_simplejwt.exceptions import (
            TokenError,
            InvalidToken,
        )
        from rest_framework.exceptions import (
            AuthenticationFailed,
            ValidationError,
        )

        try:
            result = refresh_verified_session(refresh)

            return AuthTokens(
                access=result["access"],
                refresh=result["refresh"],
            )

        except (
            TokenError,
            InvalidToken,
            AuthenticationFailed,
            ValidationError,
        ):
            raise Exception(
                "Invalid refresh token."
            ) from None

    @strawberry.mutation
    def logout(self, refresh: str) -> bool:
        from rest_framework_simplejwt.exceptions import TokenError

        try:
            token = RefreshToken(refresh)
            token.blacklist()
            return True

        except TokenError:
            # Expired, invalid or already revoked token.
            return False

    # ---------- Dealer ----------
    @strawberry.mutation
    def become_dealer(self, info: Info, input: DealerProfileInput) -> DealerType:
        user = require_user(info)
        prof = require_profile(user)

        with transaction.atomic():
            prof.role = UserProfile.Roles.DEALER
            prof.save(update_fields=["role", "updated_at"])

            dealer, _ = DealerProfile.objects.update_or_create(
                user=user,
                defaults={
                    "dealership_name": input.dealership_name,
                    "phone": input.phone,
                    "whatsapp": input.whatsapp,
                    "email_public": input.email_public,
                    "city": input.city,
                    "region": input.region,
                    "country": input.country,
                    "bio": input.bio,
                },
            )
        return dealer

    @strawberry.mutation
    def upsert_dealer_profile(self, info: Info, input: DealerProfileInput) -> DealerType:
        user = require_user(info)
        prof = require_profile(user)

        with transaction.atomic():
            if prof.role == UserProfile.Roles.CUSTOMER:
                prof.role = UserProfile.Roles.DEALER
                prof.save(update_fields=["role", "updated_at"])

            profile, _ = DealerProfile.objects.update_or_create(
                user=user,
                defaults={
                    "dealership_name": input.dealership_name,
                    "phone": input.phone,
                    "whatsapp": input.whatsapp,
                    "email_public": input.email_public,
                    "city": input.city,
                    "region": input.region,
                    "country": input.country,
                    "bio": input.bio,
                },
            )
        return profile

    # ---------- Listing ----------
    @strawberry.mutation
    def create_listing(self, info: Info, input: CreateListingInput) -> ListingType:
        dealer = require_dealer(info)

        category = Category.objects.filter(slug=input.category_slug).first()
        if not category:
            raise Exception("Category not found.")

        listing = Listing.objects.create(
            dealer=dealer,
            created_by=info.context.request.user,
            category=category,
            title=input.title,
            price=input.price,
            currency=input.currency,
            city=input.city,
            region=input.region,
            country=input.country,
            description=input.description,
        )

        if input.attributes:
            _upsert_listing_attributes(listing, input.attributes)

        return listing

    @strawberry.mutation
    def update_listing(self, info: Info, listing_id: strawberry.ID, input: UpdateListingInput) -> ListingType:
        dealer = require_dealer(info)

        # MAKUTANONI_SELLER_EDIT_LOCK_V1
        with transaction.atomic():
            listing = (
                Listing.objects.select_for_update()
                .filter(id=listing_id, dealer=dealer)
                .first()
            )

            if not listing:
                raise Exception("Listing not found.")

            if (
                listing.status != ListingStatus.DRAFT
                or listing.moderation_status != ModerationStatus.PENDING
                or listing.submitted_at is not None
            ):
                raise Exception("listing is locked for editing")

            # MAKUTANONI_PROMOTION_PRIVILEGE_GUARD_V1
            management_only_fields = (
                "is_featured",
                "spotlight_date",
                "spotlight_pinned",
            )

            if any(
                getattr(input, field, None) is not None
                for field in management_only_fields
            ):
                raise Exception(
                    "promotional fields require management privileges"
                )

            for field, value in input.__dict__.items():
                if field == "attributes":
                    continue
                if value is not None:
                    setattr(listing, field, value)

            listing.save()

            if input.attributes:
                _upsert_listing_attributes(listing, input.attributes)

        return listing

    # MAKUTANONI_SELLER_SUBMISSION_MUTATION_V1
    @strawberry.mutation
    def submit_listing(
        self,
        info: Info,
        listing_id: strawberry.ID,
    ) -> ListingType:
        dealer = require_dealer(info)

        with transaction.atomic():
            listing = (
                Listing.objects.select_for_update()
                .filter(id=listing_id, dealer=dealer)
                .first()
            )

            if not listing:
                raise Exception("Listing not found.")

            if (
                listing.status != ListingStatus.DRAFT
                or listing.moderation_status != ModerationStatus.PENDING
            ):
                raise Exception("Listing is not eligible for submission.")

            # MAKUTANONI_DESCRIPTION_READINESS_GUARD_V1
            # Existing submissions remain idempotent.
            if listing.submitted_at is None:
                if not (listing.description or "").strip():
                    raise Exception(
                        "Listing description is required before submission."
                    )

                # MAKUTANONI_IMAGE_READINESS_GUARD_V1
                if not listing.images.exists():
                    raise Exception(
                        "At least one listing image is required before submission."
                    )

                # MAKUTANONI_REQUIRED_ATTRIBUTE_SUBMISSION_GUARD_V1
                required_attributes = CategoryAttribute.objects.filter(
                    category=listing.category,
                    is_required=True,
                )

                for attribute in required_attributes:
                    stored = ListingAttributeValue.objects.filter(
                        listing=listing,
                        attribute=attribute,
                    ).first()

                    value = stored.value if stored is not None else None

                    if (
                        value is None
                        or isinstance(value, str) and not value.strip()
                        or isinstance(value, (list, dict)) and not value
                    ):
                        raise Exception(
                            f"Missing required category attribute: {attribute.key}"
                        )

                listing.submitted_at = timezone.now()
                listing.save(update_fields=["submitted_at"])

                # MAKUTANONI_BUSINESS_EVENT_INTEGRATION_V1
                from accounts.services.notifications import (
                    enqueue_listing_submitted,
                )
                enqueue_listing_submitted(listing)

        return listing

    @strawberry.mutation
    def publish_listing(self, info: Info, listing_id: strawberry.ID) -> ListingType:
        dealer = require_dealer(info)
        listing = Listing.objects.filter(id=listing_id, dealer=dealer).first()
        if not listing:
            raise Exception("Listing not found.")

        # MAKUTANONI_PUBLISH_GUARD_V1
        if (
            listing.moderation_status != ModerationStatus.APPROVED
            or listing.submitted_at is None
        ):
            raise Exception("moderation approval required")

        listing.status = ListingStatus.PUBLISHED
        listing.save(update_fields=["status"])
        return listing

    @strawberry.mutation
    def unpublish_listing(self, info: Info, listing_id: strawberry.ID) -> ListingType:
        dealer = require_dealer(info)
        listing = Listing.objects.filter(id=listing_id, dealer=dealer).first()
        if not listing:
            raise Exception("Listing not found.")
        listing.status = ListingStatus.DRAFT
        listing.save(update_fields=["status"])
        return listing

    @strawberry.mutation
    def mark_sold(self, info: Info, listing_id: strawberry.ID) -> ListingType:
        dealer = require_dealer(info)
        listing = Listing.objects.filter(id=listing_id, dealer=dealer).first()
        if not listing:
            raise Exception("Listing not found.")
        listing.status = ListingStatus.SOLD
        listing.save(update_fields=["status"])
        return listing

    @strawberry.mutation
    def delete_listing(self, info: Info, listing_id: strawberry.ID) -> bool:
        dealer = require_dealer(info)
        deleted, _ = Listing.objects.filter(id=listing_id, dealer=dealer).delete()
        return deleted > 0

    # ---------- Listing Images ----------
    @strawberry.mutation
    def set_listing_cover_image(self, info: Info, image_id: strawberry.ID) -> bool:
        dealer = require_dealer(info)
        image = (
            ListingImage.objects.select_related("listing")
            .filter(id=image_id, listing__dealer=dealer)
            .first()
        )
        if not image:
            raise Exception("Image not found.")

        with transaction.atomic():
            # MAKUTANONI_GRAPHQL_COVER_EDIT_LOCK_V1
            locked_listing = (
                Listing.objects.select_for_update()
                .get(pk=image.listing_id, dealer=dealer)
            )

            require_editable_listing_images(locked_listing)

            ListingImage.objects.filter(
                listing=locked_listing,
                is_cover=True,
            ).update(is_cover=False)

            image.is_cover = True
            image.save(update_fields=["is_cover"])

        return True

    @strawberry.mutation
    def delete_listing_image(self, info: Info, image_id: strawberry.ID) -> bool:
        dealer = require_dealer(info)

        # MAKUTANONI_GRAPHQL_DELETE_EDIT_LOCK_V1
        with transaction.atomic():
            image = (
                ListingImage.objects.filter(
                    id=image_id,
                    listing__dealer=dealer,
                )
                .first()
            )

            if not image:
                return False

            locked_listing = (
                Listing.objects.select_for_update()
                .get(pk=image.listing_id, dealer=dealer)
            )

            require_editable_listing_images(locked_listing)

            deleted, _ = ListingImage.objects.filter(
                pk=image.pk,
                listing=locked_listing,
            ).delete()

            return deleted > 0

    @strawberry.mutation
    def reorder_listing_images(self, info: Info, listing_id: strawberry.ID, image_ids: list[strawberry.ID]) -> bool:
        dealer = require_dealer(info)

        listing = Listing.objects.filter(id=listing_id, dealer=dealer).first()
        if not listing:
            raise Exception("Listing not found.")

        # MAKUTANONI_GRAPHQL_REORDER_EDIT_LOCK_V1
        with transaction.atomic():
            locked_listing = (
                Listing.objects.select_for_update()
                .get(pk=listing.pk, dealer=dealer)
            )

            require_editable_listing_images(locked_listing)

            images = {
                str(img.id): img
                for img in ListingImage.objects.filter(
                    listing=locked_listing
                )
            }

            for index, img_id in enumerate(image_ids):
                img = images.get(str(img_id))
                if img:
                    img.sort_order = index
                    img.save(update_fields=["sort_order"])

        return True

    @strawberry.mutation
    def upload_listing_images(
        self, info: Info, listing_id: strawberry.ID,
        files: List[Upload]
    ) -> List[ListingImageType]:
        # MAKUTANONI_GRAPHQL_LIMIT_V2
        from django.core.exceptions import ValidationError
        from market.utils.image_sanitizer import sanitize_listing_image

        dealer = require_dealer(info)

        listing = Listing.objects.filter(
            id=listing_id, dealer=dealer
        ).first()

        if not listing:
            raise Exception("Listing not found.")

        if not files:
            raise ValidationError("Please select at least one image.")

        if len(files) > 5:
            raise ValidationError(
                "Maximum 5 images allowed per listing."
            )

        # Validate the complete batch before writing any files.
        safe_files = [
            sanitize_listing_image(f)
            for f in files
        ]

        with transaction.atomic():
            # Lock the parent listing to serialize concurrent uploads.
            # MAKUTANONI_GRAPHQL_UPLOAD_EDIT_LOCK_V1
            locked_listing = (
                Listing.objects.select_for_update()
                .get(pk=listing.pk, dealer=dealer)
            )

            require_editable_listing_images(locked_listing)

            existing_count = ListingImage.objects.filter(
                listing=listing
            ).count()

            if existing_count + len(safe_files) > 5:
                raise ValidationError(
                    f"Maximum 5 images per listing. "
                    f"This listing already has {existing_count}."
                )

            max_sort = (
                ListingImage.objects.filter(listing=listing)
                .order_by("-sort_order")
                .values_list("sort_order", flat=True)
                .first()
            )

            next_sort = int(max_sort or 0)

            has_cover = ListingImage.objects.filter(
                listing=listing,
                is_cover=True,
            ).exists()

            created = []

            for safe_file in safe_files:
                next_sort += 1

                image = ListingImage.objects.create(
                    listing=listing,
                    image=safe_file,
                    sort_order=next_sort,
                    is_cover=False,
                )

                created.append(image)

            if not has_cover and created:
                created[0].is_cover = True
                created[0].save(update_fields=["is_cover"])

        return created

    # ---------- Leads ----------
    # MAKUTANONI_INDIVIDUAL_LEAD_READ_V1
    @strawberry.mutation
    def mark_lead_read(
        self,
        info: Info,
        lead_id: strawberry.ID,
    ) -> bool:
        dealer = require_dealer(info)

        try:
            inquiry_id = int(lead_id)
        except (TypeError, ValueError):
            raise Exception("Inquiry not found.")

        if inquiry_id <= 0 or inquiry_id > 9223372036854775807:
            raise Exception("Inquiry not found.")

        leads = InquiryLead.objects.filter(
            id=inquiry_id,
            dealer=dealer,
        )

        if not leads.exists():
            raise Exception("Inquiry not found.")

        leads.filter(is_read=False).update(
            is_read=True,
            read_at=timezone.now(),
        )

        return True

    @strawberry.mutation
    def mark_all_leads_read(self, info: Info) -> bool:
        dealer = require_dealer(info)
        InquiryLead.objects.filter(dealer=dealer, is_read=False).update(
            is_read=True,
            read_at=timezone.now(),
        )
        return True

    # ---------- Public actions ----------
    @strawberry.mutation
    def create_inquiry(self, listing_id: strawberry.ID, input: CreateInquiryInput) -> InquiryLeadType:
        listing = (
            Listing.objects.select_related("dealer", "category")
            .filter(id=listing_id, status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED)
            .first()
        )
        if not listing:
            raise Exception("Listing not found or not published.")

        lead = InquiryLead.objects.create(
            listing=listing,
            dealer=listing.dealer,
            name=input.name,
            phone=input.phone,
            email=input.email,
            message=input.message,
            source=input.source,
        )
        return lead

    @strawberry.mutation
    def toggle_favorite(self, info: Info, listing_id: strawberry.ID) -> bool:
        user = require_user(info)
        listing = Listing.objects.filter(id=listing_id, status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED).first()
        if not listing:
            raise Exception("Listing not found.")

        fav = Favorite.objects.filter(user=user, listing=listing).first()
        if fav:
            fav.delete()
            return False

        Favorite.objects.create(user=user, listing=listing)
        return True

    @strawberry.mutation
    def increment_listing_view(self, listing_id: strawberry.ID) -> int:
        listing = Listing.objects.filter(id=listing_id, status=ListingStatus.PUBLISHED, moderation_status=ModerationStatus.APPROVED).first()
        if not listing:
            raise Exception("Listing not found.")
        Listing.objects.filter(pk=listing.pk).update(views_count=F("views_count") + 1)
        listing.refresh_from_db(fields=["views_count"])
        return listing.views_count


schema = strawberry.Schema(query=Query, mutation=Mutation)

# MAKUTANONI_VERIFIED_AUTH_INTEGRATION_V1
# MAKUTANONI_AUTH_ENDPOINT_GUARDS_V1
