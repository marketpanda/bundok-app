import * as SecureStore from "expo-secure-store"


const SESSION_KEY = "ambangeg.auth.session"

export type AuthSession = {
    accessToken: string
    idToken: string
    refreshToken: string | null
    expiresAt: number
}

export async function saveAuthSession(
    session: AuthSession
): Promise<void> {
    await SecureStore.setItemAsync(
        SESSION_KEY,
        JSON.stringify(session)
    )
}

export async function loadAuthSession():
    Promise<AuthSession | null> {
        const stored = await SecureStore.getItemAsync(
            SESSION_KEY
        )

        if (!stored) return null

        try {
            const session  = JSON.parse(stored) as AuthSession
            console.log("[Auth] Session field types: ", {
                accessToken: typeof session.accessToken,
                idToken: typeof session.idToken,
                refreshToken: typeof session.refreshToken,
                expiresAt: typeof session.expiresAt
            })

            if (
                typeof session.accessToken !== "string" ||
                typeof session.idToken !== "string" ||
                typeof session.expiresAt !== "number" ||
                (session.refreshToken !== null &&
                    typeof session.refreshToken !== "string"
                )
            ) {
                return null
            }
            return session

        } catch {
            return null
        }
    }

export async function clearAuthSession():
    Promise<void> {
        await SecureStore.deleteItemAsync(SESSION_KEY)
    }