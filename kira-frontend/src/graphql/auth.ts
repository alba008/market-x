// MAKUTANONI_VERIFIED_FRONTEND_AUTH_V1
import { gql } from "urql";

export const REGISTER_MUTATION = gql`
  mutation Register($username: String!, $email: String!) {
    register(username: $username, email: $email) {
      verificationRequired
      message
    }
  }
`;

export const LOGIN_MUTATION = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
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
