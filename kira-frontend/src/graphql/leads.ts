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
