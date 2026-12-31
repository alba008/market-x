import { gql } from "urql";

/**
 * ✅ Public catalog
 */
export const CATEGORIES_QUERY = gql`
query Categories {
  categories {
    id
    name
    slug
    icon
    isActive
    sortOrder
    subcategories {
      id
      name
      slug
      icon
      isActive
      sortOrder
    }
  }
}
`;

/**
 * ✅ Only keep this if your backend still has categoryAttributes(categorySlug)
 * If it errors, remove its usage on the frontend for now.
 */
export const CATEGORY_ATTRIBUTES_QUERY = gql`
  query CategoryAttributes($categorySlug: String!) {
    categoryAttributes(categorySlug: $categorySlug) {
      id
      key
      label
      dataType
      isFilterable
      isRequired
      choices
      sortOrder
    }
  }
`;

/**
 * ✅ NEW: listingsPage (not listingsPageV2)
 * ✅ NEW: ListingsFilterInput (not ListingsV2FilterInput)
 * ✅ Removed: category + attributeValues (because V1 CarListingType doesn't have them)
 */
export const LISTINGS_PAGE_QUERY = gql`
  query ListingsPage($filters: ListingsFilterInput, $pagination: PaginationInput) {
    listingsPage(filters: $filters, pagination: $pagination) {
      totalCount
      pageInfo {
        limit
        offset
        hasNext
        hasPrev
      }
      results {
        id
        title
        slug
        price
        currency
        city
        region
        country
        status
        isFeatured
        createdAt

        dealer {
          dealershipName
          phone
          whatsapp
          city
          region
          country
        }

        images {
          id
          isCover
          sortOrder
          imageUrl
          thumbnailUrl
        }

        isFavorited
      }
    }
  }
`;

/**
 * ✅ NEW: toggleFavorite (not toggleFavoriteV2)
 */
export const TOGGLE_FAVORITE_MUTATION = gql`
  mutation ToggleFavorite($listingId: ID!) {
    toggleFavorite(listingId: $listingId)
  }
`;

/**
 * ✅ Listing detail query for your ListingDetailPage
 */
export const LISTING_QUERY = gql`
  query Listing($listingId: ID!) {
    listing(listingId: $listingId) {
      id
      title
      slug
      description
      price
      currency
      city
      region
      country
      status
      isFeatured
      createdAt

      dealer {
        dealershipName
        phone
        whatsapp
        city
        region
        country
      }

      images {
        id
        isCover
        sortOrder
        imageUrl
        thumbnailUrl
      }

      isFavorited
    }
  }
`;


export const MARKET_META_QUERY = /* GraphQL */ `
  query MarketMeta {
    marketMeta {
      currencies { value label }
      fuelTypes { value label }
      transmissions { value label }
    }
  }
`;
