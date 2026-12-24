type HttpRequestOptions = {
    method: string
    headers: Record<string, string>
    body?: string
    signal?: AbortSignal
    onResponseStarted?: () => void
}

type HttpResponse = Pick<Response, "ok" | "status" | "json">

// React Native's XMLHttpRequest buffers the complete response. This avoids
// Expo SDK 57's global fetch/body-read hangs without changing global networking.
export function httpRequest(
    url: string,
    { method, headers, body, signal, onResponseStarted }: HttpRequestOptions
): Promise<HttpResponse> {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(new Error("Request cancelled"))
            return
        }

        const xhr = new XMLHttpRequest()
        const cleanup = () => {
            signal?.removeEventListener("abort", cancel)
            xhr.onload = xhr.onerror = xhr.onabort = xhr.onreadystatechange = null
        }
        const fail = (error: Error) => {
            cleanup()
            reject(error)
        }
        const cancel = () => {
            fail(new Error("Request cancelled"))
            xhr.abort()
        }

        xhr.onreadystatechange = () => {
            if (xhr.readyState >= 2) onResponseStarted?.()
        }

        xhr.onload = () => {
            const status = xhr.status
            const text = xhr.responseText
            cleanup()
            resolve({
                status,
                ok: status >= 200 && status < 300,
                json: async () => JSON.parse(text),
            })
        }
        xhr.onerror = () => fail(new Error("Network request failed. Check your connection and try again."))
        xhr.onabort = () => fail(new Error("Request cancelled"))
        signal?.addEventListener("abort", cancel, { once: true })

        try {
            xhr.open(method, url, true)
            Object.entries(headers).forEach(([name, value]) => xhr.setRequestHeader(name, value))
            xhr.send(body ?? null)
        } catch (error) {
            cleanup()
            reject(error)
        }
    })
}
