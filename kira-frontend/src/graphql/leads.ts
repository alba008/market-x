import { gql } from "urql";

export const UNREAD_LEADS_COUNT_QUERY = gql`
  query UnreadLeadsCount {
    unreadLeadsCount
  }
`;

export const MARK_ALL_LEADS_READ_MUTATION = gql`
  mutation MarkAllLeadsRead {
    markAllLeadsRead
  }
`;

// MAKUTANONI_SHARED_LEADS_OPERATIONS_V1

export type Lead = {
  id: string;
  createdAt: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  message?: string | null;
  source?: string | null;
  isRead: boolean;
  readAt: string | null;
  listing?: {
    id: string;
    title?: string | null;
  } | null;
};

export const MY_LEADS_QUERY = gql`
  query MyLeads {
    myLeads {
      id
      createdAt
      name
      phone
      email
      message
      source
      isRead
      readAt
      listing {
        id
        title
      }
    }
  }
`;

export const MARK_LEAD_READ_MUTATION = gql`
  mutation MarkLeadRead($leadId: ID!) {
    markLeadRead(leadId: $leadId)
  }
`;
