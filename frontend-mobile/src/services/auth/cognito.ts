
import {
  makeRedirectUri,
  type DiscoveryDocument,
} from "expo-auth-session";

const userPoolId =
  process.env.EXPO_PUBLIC_COGNITO_USER_POOL_ID;

const clientId =
  process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID;

const rawDomain =
  process.env.EXPO_PUBLIC_COGNITO_DOMAIN;

const domain = rawDomain
  ?.trim()
  .replace(/^https?:\/\//, "")
  .replace(/\/+$/, "");

export const cognitoConfig = {
  userPoolId,
  clientId,
  domain,
  redirectUri: makeRedirectUri({
    native: "frontendmobile://profile",
  }),
};

export const cognitoDiscovery: DiscoveryDocument | null =
  domain
    ? {
        authorizationEndpoint:
          `https://${domain}/oauth2/authorize`,
        tokenEndpoint:
          `https://${domain}/oauth2/token`,
        revocationEndpoint:
          `https://${domain}/oauth2/revoke`,
      }
    : null;

console.log("Cognito configuration:", {
  hasDomain: Boolean(domain),
  authorizationEndpoint:
    cognitoDiscovery?.authorizationEndpoint ?? "MISSING",
});
