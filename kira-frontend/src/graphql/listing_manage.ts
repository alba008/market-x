import { gql } from "urql";

export const CATEGORIES_QUERY = gql`
  query Categories {
    categories {
      id
      name
      slug
      representativeImageUrl
    }
  }
`;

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

export const CREATE_LISTING_MUTATION = gql`
  mutation CreateListing($input: CreateListingInput!) {
    createListing(input: $input) {
      id
      title
      slug
      status
      createdAt
    }
  }
`;

export const UPDATE_LISTING_MUTATION = gql`
  mutation UpdateListing($listingId: ID!, $input: UpdateListingInput!) {
    updateListing(listingId: $listingId, input: $input) {
      id
      title
      slug
      status
      createdAt
    }
  }
`;

export const PUBLISH_LISTING_MUTATION = gql`
  mutation PublishListing($listingId: ID!) {
    publishListing(listingId: $listingId) {
      id
      status
    }
  }
`;

export const UNPUBLISH_LISTING_MUTATION = gql`
  mutation UnpublishListing($listingId: ID!) {
    unpublishListing(listingId: $listingId) {
      id
      status
    }
  }
`;

export const MARK_SOLD_MUTATION = gql`
  mutation MarkSold($listingId: ID!) {
    markSold(listingId: $listingId) {
      id
      status
    }
  }
`;
