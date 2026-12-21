import { vi } from "vitest"
import type { FetchLike } from "../src"

export interface RecordedCall {
  url: string
  method: string
  headers: Record<string, string>
  body: unknown
}

/** fetch factice : renvoie les réponses dans l'ordre et enregistre chaque appel. */
export function mockFetch(...responses: Array<{ status?: number; body?: unknown; raw?: string }>) {
  const calls: RecordedCall[] = []
  let i = 0
  const fn = vi.fn<FetchLike>(async (url, init) => {
    calls.push({
      url,
      method: init?.method ?? "GET",
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    })
    const r = responses[Math.min(i++, responses.length - 1)] ?? {}
    const text = r.raw ?? (r.body === undefined ? "" : JSON.stringify(r.body))
    return new Response(text, { status: r.status ?? 200 })
  })
  return { fetch: fn, calls }
}

/** Fabrique un JWT non signé avec l'expiration voulue (en secondes depuis maintenant). */
export function makeJwt(expiresInSeconds: number | null, extra: Record<string, unknown> = {}): string {
  const encode = (obj: object) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url")
  const payload: Record<string, unknown> = { sub: "user@example.com", ...extra }
  if (expiresInSeconds !== null) payload.exp = Math.floor(Date.now() / 1000) + expiresInSeconds
  return `${encode({ alg: "HS384" })}.${encode(payload)}.signature`
}

export const sampleUser = (expiresIn = 900) => ({
  email: "user@example.com",
  firstName: "Ada",
  lastName: "Lovelace",
  accessToken: makeJwt(expiresIn),
  refreshToken: makeJwt(7 * 24 * 3600),
  tokenType: "Bearer",
  expiresIn,
})
