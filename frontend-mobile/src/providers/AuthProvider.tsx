import { type AuthSession, clearAuthSession, loadAuthSession, saveAuthSession } from "@/services/auth/session-storage"
import type { TokenResponse } from "expo-auth-session"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react"
import { refreshCognitoSession } from "@/services/auth/refresh-session";
import { AppState, Platform } from "react-native";
import { useQueryClient } from "@tanstack/react-query";

const REFRESH_BUFFER_MS = 5 * 60 * 1000

type AuthContextValue = {
    session: AuthSession | null
    isLoading: boolean
    isSignedIn: boolean
    completeSignIn: (
        tokens: TokenResponse
    ) => Promise<void>
    signOut: () => Promise<void>
    getAccessToken: () => Promise<string | null>
}

const AuthContext =
    createContext<AuthContextValue | null>(null)

export function AuthProvider({
    children,
}: {
    children: ReactNode
}) {
    const [session, setSession] = useState<AuthSession | null>(null)

    const [isLoading, setIsLoading] = useState(true)

    const queryClient = useQueryClient()

    useEffect(() => {
        if (!session) return
        const timeout = setTimeout(() => {
            setSession(null)
        }, Math.max(0, session.expiresAt - Date.now()))
        return () => clearTimeout(timeout)
    }, [session])

    // share one operation across simultaneous refresh requests
    const refreshPromiseRef =
        useRef<Promise<AuthSession | null> | null>(null)

    const authVersionRef = useRef(0)
    const signingOutRef = useRef(false)

    const ensureValidSession = useCallback(async () => {
        if (signingOutRef.current) return null

        if (refreshPromiseRef.current) {
            console.log("[Auth] Reusing session check")
            return refreshPromiseRef.current
        }
        const version  = authVersionRef.current
        const operation = (async (): Promise<AuthSession | null> => {
            const stored = await loadAuthSession()

            if (version !== authVersionRef.current) return null
            if (!stored) {
                console.log("[Auth] No stored session")
                setSession(null)
                return null
            }

            const needsRefresh =
                stored.expiresAt <= Date.now() + REFRESH_BUFFER_MS
            if (!needsRefresh) {
                console.log("[Auth] Token still valid")
                setSession(stored)
                return stored
            }

            console.log("[Auth] Refreshing Cognito session")

            try {
                const refreshed = await refreshCognitoSession(stored)

                // dont persists results from an invalidated operation
                if (version !== authVersionRef.current) return null
                await saveAuthSession(refreshed)

                if (version !== authVersionRef.current) return null

                setSession(refreshed)
                console.log("[Auth] Token refresh successful")

                return refreshed

            } catch (error) {
                if (version !==authVersionRef.current) return null
                console.warn(
                    "[Auth] Token refresh failed",
                    error instanceof Error
                        ? error.message
                        : String(error)
                )

                // preserve a still-dvalid access token after
                // a temporary refresh failure
                const fallback = stored.expiresAt > Date.now() ? stored : null
                setSession(fallback)
                return fallback
            }
        })()

        refreshPromiseRef.current = operation
        try {
            return await operation
        } finally {
            if (refreshPromiseRef.current === operation) {
                refreshPromiseRef.current = null
            }
        }
    }, [])


    useEffect(() => {
        let mounted = true
        const initialize = async () => {
            console.log("[Auth] Initializing session")
            try {
                 await ensureValidSession()
            } catch (error) {
                console.warn("[Auth] Initialization failed;", error)
            } finally {
                if (mounted) {
                    setIsLoading(false)
                    console.log("[Auth] Initialization complete")
                }
            }
        }
        void initialize()

        return () => {
            mounted = false
        }

    }, [ensureValidSession])

    useEffect(() => {
        const handleForeground = () => {
            console.log("[Auth] Foreground detected")
            void ensureValidSession().catch((error) => {
                console.warn(
                    "[Auth] Foreground session check failed:",
                    error instanceof Error ? error.message : String(error)
                )
            })
        }

        const changeSubscription = AppState.addEventListener(
            "change",
            (nextState) => {
                if (nextState === "active") {
                    handleForeground()
                }
            }
        )

        const focusSubscription =
            Platform.OS === "android"
                ? AppState.addEventListener("focus", handleForeground)
                : null

        return () => {
            changeSubscription.remove()
            focusSubscription?.remove()
        }

    }, [ensureValidSession])

    useEffect(() => {
        if (!session) return
        console.log("[Auth] Periodic session checks enabled")
        const interval = setInterval(() => {

            console.log("[Auth] Schedule session check")
            void ensureValidSession().catch((error) => {
                console.warn(
                    "[Auth] Schedule session check failed:",
                    error instanceof Error
                        ? error.message
                        : String(error)
                )
            })
        }, 60 * 1000)
        return () => {
            clearInterval(interval)
            console.log("[Auth] Periodic session checks stopped")
        }
    }, [session, ensureValidSession])



    const completeSignIn = useCallback(
        async (tokens: TokenResponse) => {
            if (!tokens.accessToken || !tokens.idToken) {
                throw new Error("Missing Cognito tokens")
            }

            authVersionRef.current += 1

            await refreshPromiseRef.current?.catch(() => null)

            const nextSession: AuthSession = {
                accessToken: tokens.accessToken,
                idToken: tokens.idToken,
                refreshToken: tokens.refreshToken ?? null,
                expiresAt:
                    Date.now() +
                    (tokens.expiresIn ?? 3600) * 1000
            }

            await saveAuthSession(nextSession)

            setSession(nextSession)
            console.log("[Auth] Sign-in session saved")

        }, []
    )

    const signOut = useCallback(async () => {
        signingOutRef.current = true
        authVersionRef.current += 1
        setSession(null)

        try {
            // wait for any ongoing operation
            await refreshPromiseRef.current?.catch(() => null)

            await queryClient.cancelQueries({
                queryKey: ['my-climbs']
            })

            await clearAuthSession()

            queryClient.removeQueries({
                queryKey: ['my-climbs']
            })

            console.log("[Auth] Local session cleared")
        } finally {
            signingOutRef.current = false
        }
    }, [queryClient])

    const getAccessToken = useCallback(async (): Promise<string | null> => {
        const validSession = await ensureValidSession()

        if (!validSession) {
            return null
        }

        if (validSession.expiresAt <= Date.now()) {
            return null
        }

        return validSession.accessToken
    }, [ensureValidSession])

    return (
        <AuthContext.Provider
            value={{
                session,
                isLoading,
                isSignedIn: Boolean(session),
                completeSignIn,
                signOut,
                getAccessToken
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        )
    }
    return context
}
