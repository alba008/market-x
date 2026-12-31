import { gql } from "urql";

export const DEALER_DASHBOARD_QUERY = gql`
  query DealerDashboard {
    myDealerProfile {
      id
      name
      slug
      phone
      city
      country
    }

    myListings {
      id
      status
      viewsCount
      isFeatured
    }

    myLeads {
      id
      status
      createdAt
    }
  }
`;
