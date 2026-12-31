import { gql } from "urql";

export const MY_DEALER_PROFILE_QUERY = gql`
  query MyDealerProfile {
    myDealerProfile {
      id
      dealershipName
      phone
      whatsapp
      emailPublic
      city
      region
      country
      bio
      isVerified
      createdAt
    }
  }
`;

export const UPSERT_DEALER_PROFILE_MUTATION = gql`
  mutation UpsertDealerProfile($input: DealerProfileInput!) {
    upsertDealerProfile(input: $input) {
      id
      dealershipName
      phone
      whatsapp
      emailPublic
      city
      region
      country
      bio
      isVerified
      createdAt
    }
  }
`;
