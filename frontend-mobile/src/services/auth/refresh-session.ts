import { refreshAsync } from "expo-auth-session";
import { cognitoConfig, cognitoDiscovery } from "./cognito";
import type { AuthSession } from "./session-storage";


export async function refreshCognitoSession(
    currentSession: AuthSession
): Promise<AuthSession> {
    const clientId = cognitoConfig.clientId
    const discovery = cognitoDiscovery
    const refreshToken = currentSession.refreshToken

    if (!clientId || !discovery?.tokenEndpoint) {
        throw new Error("Cognito configuration is missing")
    }

    if (!refreshToken) {
        throw new Error("No refresh token available")
    }

    const response = await refreshAsync(
        {
            clientId,
            refreshToken,
        },
        discovery
    )

    if (!response.accessToken || !response.idToken) {
        throw new Error("Cognito returned incomplete tokens")
    }

    return {
        accessToken: response.accessToken,
        idToken: response.idToken,

        refreshToken:
            response.refreshToken ?? refreshToken,
        expiresAt:
            Date.now() +
            (response.expiresIn ?? 3600) * 1000
    }
}
