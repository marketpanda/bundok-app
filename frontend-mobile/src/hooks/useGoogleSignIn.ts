import { useAuth } from "@/providers/AuthProvider";
import { cognitoConfig, cognitoDiscovery } from "@/services/auth/cognito";
import { exchangeCodeAsync, ResponseType, useAuthRequest } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import { useRef, useState } from "react";

WebBrowser.maybeCompleteAuthSession();

type SignInStatus = "idle" | "exchanging" | "success" | "error";

export function useGoogleSignIn() {
    const [status, setStatus] = useState<SignInStatus>("idle");
    const signingIn = useRef(false);
    const { completeSignIn } = useAuth();
    const [request, , promptAsync] = useAuthRequest(
        {
            clientId: cognitoConfig.clientId ?? "",
            redirectUri: cognitoConfig.redirectUri,
            responseType: ResponseType.Code,
            scopes: ["openid", "email", "profile"],
            usePKCE: true,
            extraParams: { identity_provider: "Google" },
        },
        cognitoDiscovery
    );

    const signIn = async () => {
        if (!request || !cognitoConfig.clientId || !cognitoDiscovery?.tokenEndpoint || signingIn.current) return;

        signingIn.current = true;
        setStatus("idle");
        try {
            const response = await promptAsync({ browserPackage: "com.android.chrome" });
            if (response.type === "cancel" || response.type === "dismiss") return;
            if (response.type !== "success") {
                throw new Error("Google authorization failed");
            }
            const code = response.params.code;
            if (!code || !request.codeVerifier) {
                throw new Error("Missing authorization code or PKCE verifier");
            }

            setStatus("exchanging");
            const tokens = await exchangeCodeAsync(
                {
                    clientId: cognitoConfig.clientId,
                    code,
                    redirectUri: cognitoConfig.redirectUri,
                    extraParams: { code_verifier: request.codeVerifier },
                },
                cognitoDiscovery
            );
            await completeSignIn(tokens);
            setStatus("success");
        } catch (error) {
            setStatus("error");
            console.error("Google sign-in failed:", error instanceof Error ? error.message : String(error));
        } finally {
            signingIn.current = false;
        }
    };

    return {
        signIn,
        status,
        isReady: Boolean(request) && Boolean(cognitoConfig.clientId) && Boolean(cognitoDiscovery),
    };
}
