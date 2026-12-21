import { VaultError } from "./errors"

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface HttpOptions {
  baseUrl: string
  headers?: Record<string, string>
  fetch?: FetchLike
  timeoutMs?: number
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

export type Request = <T>(method: HttpMethod, path: string, body?: unknown) => Promise<T>

export const DEFAULT_TIMEOUT_MS = 15_000

/** Supprime le « / » final pour éviter les doubles barres dans les URLs. */
export function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "")
}

/** Client HTTP minimal basé sur fetch : JSON, délai maximal et erreurs typées. */
export function createHttp(options: HttpOptions): Request {
  const baseUrl = normalizeBaseUrl(options.baseUrl)
  // Appel via une fonction fléchée : `window.fetch` détaché de `window` lève « Illegal invocation ».
  const doFetch: FetchLike = options.fetch ?? ((input, init) => globalThis.fetch(input, init))
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS

  return async function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    let response: Response
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })
    } catch (error) {
      if (controller.signal.aborted) {
        throw new VaultError(`Le serveur SecureVault n'a pas répondu après ${timeoutMs} ms`, 0)
      }
      throw new VaultError("Impossible de joindre le serveur SecureVault", 0)
    } finally {
      clearTimeout(timer)
    }

    const data = await parseBody(response)

    if (!response.ok) {
      const payload = (data ?? {}) as { message?: unknown; errors?: unknown }
      const message =
        typeof payload.message === "string" && payload.message
          ? payload.message
          : `Requête refusée (HTTP ${response.status})`
      const errors =
        payload.errors && typeof payload.errors === "object"
          ? (payload.errors as Record<string, string>)
          : undefined
      throw new VaultError(message, response.status, errors)
    }

    return data as T
  }
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
