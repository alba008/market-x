import { gql } from "urql";

export const LISTING_OF_DAY = gql`
  query ListingOfDay {
    listingOfDay {
      id
      title
      slug
      price
      currency
      city
      region
      country
      isFeatured
      spotlightPinned
      spotlightDate
      images {
        id
        isCover
        sortOrder
        imageUrl
        thumbnailUrl
      }
      category { id name slug }
      dealer { id dealershipName phone whatsapp city region country }
    }
  }
`;
