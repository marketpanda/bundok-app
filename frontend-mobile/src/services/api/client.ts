import { httpRequest } from "./http-request"

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL
const REQUEST_TIMEOUT_MS = 30_000

type ApiRequestOptions = {
    method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH"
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

    const baseUrl = API_BASE_URL
    const controller = new AbortController()
    let timeout: ReturnType<typeof setTimeout> | undefined
    let responseStarted = false
    let cancel: () => void = () => {}
    const interrupted = new Promise<never>((_, reject) => {
        cancel = () => {
            reject(new Error("Request cancelled"))
            controller.abort()
        }
        timeout = setTimeout(() => {
            const stage = responseStarted ? "receiving response" : "waiting for response"
            const guidance = method === "GET"
                ? "Please try again."
                : "Your changes may have been saved. Refresh the climb before retrying."
            reject(new Error(`Request timed out (${method}, ${stage}). ${guidance}`))
            controller.abort()
        }, REQUEST_TIMEOUT_MS)
    })

    signal?.addEventListener("abort", cancel, { once: true })
    if (signal?.aborted) cancel()

    // Race the entire response, including JSON parsing: some native fetch
    // implementations do not settle promptly when an aborted request hangs.
    try {
        return await Promise.race([interrupted, request()])
    } finally {
        clearTimeout(timeout)
        signal?.removeEventListener("abort", cancel)
    }

    async function request(): Promise<T> {
        const response = await httpRequest(
            `${baseUrl.replace(/\/$/, "")}${path}`,
            {
                method,
                signal: controller.signal,
                onResponseStarted: () => { responseStarted = true },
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
            const responseBody = await response
                .json()
                .catch(() => null)

            const message =
                typeof responseBody?.error === "string"
                ? responseBody.error
                : `API request failed (${response.status})`

            console.log("[API Error]", {
                path,
                method,
                status: response.status,
                message
            })
            // throw new Error(`API request failed (${response.status})`)
            if (response.status === 401) {
                throw new Error("Please sign in again")
            }
            if (response.status === 429) {
                throw new Error("Too many reqeuest. Try again later")
            }

            throw new Error(message)
        }

        if (response.status === 204) {
            return undefined as T
        }


        return (await response.json()) as T
    }
}
