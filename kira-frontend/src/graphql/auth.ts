import { gql } from "urql";

export const REGISTER_MUTATION = gql`
  mutation Register($username: String!, $email: String!, $password: String!) {
    register(username: $username, email: $email, password: $password) {
      user {
        id
        username
        email
        role
        isStaff
        isSuperuser
      }
      tokens {
        access
        refresh
      }
    }
  }
`;

export const LOGIN_MUTATION = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      user {
        id
        username
        email
        role
        isStaff
        isSuperuser
      }
      tokens {
        access
        refresh
      }
    }
  }
`;

export const REFRESH_TOKEN_MUTATION = gql`
  mutation RefreshToken($refresh: String!) {
    refreshToken(refresh: $refresh) {
      access
      refresh
    }
  }
`;

export const LOGOUT_MUTATION = gql`
  mutation Logout($refresh: String!) {
    logout(refresh: $refresh)
  }
`;
