import { gql } from "urql";

/**
 * ✅ Dealer inbox
 */
export const MY_LEADS_QUERY = gql`
  query MyLeads {
    myLeads {
      id
      name
      phone
      email
      message
      source
      createdAt
      listing {
        id
        title
        slug
      }
    }
  }
`;

/**
 * ✅ Buyer -> Dealer message
 * Your schema uses: createInquiry(listingId: ID!, input: CreateInquiryInput!)
 *
 * We keep the input minimal (message only).
 * If backend supports name/phone/email/source too, we can extend later.
 */

export const CREATE_INQUIRY_MUTATION = gql`
  mutation CreateInquiry($listingId: ID!, $input: CreateInquiryInput!) {
    createInquiry(listingId: $listingId, input: $input) {
      id
      createdAt
    }
  }
`;

/**
 * Optional: if you later want to introspect the input fields
 * __type(name:"CreateInquiryInput"){ inputFields{ name } }
 */
