import { describe, expect, it } from "vitest"
import { VaultAdmin } from "../src"
import { mockFetch } from "./helpers"

const BASE = "https://api.test"

describe("VaultAdmin", () => {
  it("exige la clé secrète et une baseUrl valide", () => {
    expect(() => new VaultAdmin("", BASE)).toThrow(/secretKey/)
    expect(() => new VaultAdmin("sk", "")).toThrow(/baseUrl/)
  })

  it("envoie la clé secrète dans l'en-tête X-Secret-Key", async () => {
    const { fetch, calls } = mockFetch({ body: [] })
    await new VaultAdmin("sk_secret", BASE, { fetch }).getUsers()
    expect(calls[0]).toMatchObject({ url: `${BASE}/sdk/admin/users`, method: "GET" })
    expect(calls[0].headers["X-Secret-Key"]).toBe("sk_secret")
  })

  it("encode l'email dans les URLs", async () => {
    const { fetch, calls } = mockFetch({ body: { message: "ok" } })
    const admin = new VaultAdmin("sk", BASE, { fetch })

    await admin.deleteUser("a+b@example.com")
    await admin.disableUser("a/b@example.com")
    await admin.enableUser("a@example.com")

    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      `DELETE ${BASE}/sdk/admin/users/a%2Bb%40example.com`,
      `PATCH ${BASE}/sdk/admin/users/a%2Fb%40example.com/disable`,
      `PATCH ${BASE}/sdk/admin/users/a%40example.com/enable`,
    ])
  })

  it("recherche les utilisateurs avec pagination", async () => {
    const page = { users: [], totalElements: 0, totalPages: 0, currentPage: 2 }
    const { fetch, calls } = mockFetch({ body: page })

    await expect(new VaultAdmin("sk", BASE, { fetch }).searchUsers({ query: "ada l", page: 2, size: 5 })).resolves.toEqual(page)
    expect(calls[0].url).toBe(`${BASE}/sdk/admin/users/search?query=ada+l&page=2&size=5`)
  })

  it("utilise des valeurs par défaut pour la recherche", async () => {
    const { fetch, calls } = mockFetch({ body: {} })
    await new VaultAdmin("sk", BASE, { fetch }).searchUsers()
    expect(calls[0].url).toBe(`${BASE}/sdk/admin/users/search?query=&page=0&size=10`)
  })

  it("vérifie un jeton", async () => {
    const { fetch, calls } = mockFetch({ body: { valid: true, email: "a@b.c", expired: false } })
    await expect(new VaultAdmin("sk", BASE, { fetch }).verifyToken("jwt")).resolves.toMatchObject({ valid: true })
    expect(calls[0]).toMatchObject({ url: `${BASE}/sdk/admin/verify-token`, method: "POST", body: { token: "jwt" } })
  })

  it("liste et révoque les sessions", async () => {
    const { fetch, calls } = mockFetch({ body: { sessions: [] } }, { body: { message: "ok" } })
    const admin = new VaultAdmin("sk", BASE, { fetch })

    await admin.getSessions({ page: 1 })
    await admin.revokeSession(42)

    expect(calls[0].url).toBe(`${BASE}/sdk/admin/sessions?page=1&size=10`)
    expect(calls[1]).toMatchObject({ url: `${BASE}/sdk/admin/sessions/42`, method: "DELETE" })
  })

  it("remonte un refus de la clé secrète", async () => {
    const { fetch } = mockFetch({ status: 401, body: { status: 401, message: "Clé secrète invalide" } })
    await expect(new VaultAdmin("bad", BASE, { fetch }).getUsers()).rejects.toMatchObject({
      status: 401,
      message: "Clé secrète invalide",
    })
  })
})
