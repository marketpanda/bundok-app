const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL

type ApiRequestOptions = {
    method?: "GET" | "POST" | "PUT" | "DELETE"
    accessToken?: string
    body?: unknown
    signal?: AbortSignal
}

export async function apiClient<T>(
    path: string,
    {
        method = "GET",
        accessToken,
        body,
        signal,
    }: ApiRequestOptions
): Promise <T> {
    if (!API_BASE_URL) {
        throw new Error("API URl is not configured")
    }

    if (!accessToken) {
        throw new Error("Authentication required")
    }

    const response = await fetch(
        `${API_BASE_URL.replace(/\/$/, "")}${path}`,
        {
            method,
            signal,
            headers: {
                Authorization: `Bearer ${accessToken}`,
                ...(body !== undefined
                    ? { "Content-Type": "application/json"}
                    : {})
            },
            ...(body !== undefined
                ? { body: JSON.stringify(body) }
                : {})
        }

    )

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Please sign in again")
        }

        if (response.status ===429) {
            throw new Error("Too many requests. Try again later")
        }
        const errorBody = await response
            .json()
            .catch(() => null)

        const message =
            typeof errorBody?.error === "string"
                ? errorBody.error
                : `API request failed (${response.status}).`

        throw new Error(message)
    }

    if (response.status === 204) {
        return undefined as T
    }


    return (await response.json()) as T
}