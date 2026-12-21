import { describe, expect, it } from "vitest"
import { createHttp, normalizeBaseUrl } from "../src/http"
import { VaultError, isVaultError } from "../src"
import { mockFetch } from "./helpers"

describe("createHttp", () => {
  it("envoie du JSON et renvoie la réponse décodée", async () => {
    const { fetch, calls } = mockFetch({ body: { ok: true } })
    const request = createHttp({ baseUrl: "https://api.test/", fetch })

    await expect(request("POST", "/x", { a: 1 })).resolves.toEqual({ ok: true })
    expect(calls[0]).toMatchObject({
      url: "https://api.test/x",
      method: "POST",
      body: { a: 1 },
      headers: { "Content-Type": "application/json", Accept: "application/json" },
    })
  })

  it("n'envoie pas de Content-Type sans corps", async () => {
    const { fetch, calls } = mockFetch({ body: [] })
    await createHttp({ baseUrl: "https://api.test", fetch })("GET", "/y")
    expect(calls[0].headers["Content-Type"]).toBeUndefined()
  })

  it("accepte une réponse vide", async () => {
    const { fetch } = mockFetch({ status: 200 })
    await expect(createHttp({ baseUrl: "https://api.test", fetch })("DELETE", "/z")).resolves.toBeUndefined()
  })

  it("transforme une erreur de l'API en VaultError avec le message et les champs", async () => {
    const { fetch } = mockFetch({
      status: 400,
      body: { status: 400, message: "Données invalides", errors: { email: "Email invalide" } },
    })
    const error = await createHttp({ baseUrl: "https://api.test", fetch })("POST", "/x", {}).catch((e) => e)

    expect(isVaultError(error)).toBe(true)
    expect(error).toBeInstanceOf(VaultError)
    expect(error).toMatchObject({ status: 400, message: "Données invalides", errors: { email: "Email invalide" } })
  })

  it("donne un message générique si l'erreur n'est pas du JSON", async () => {
    const { fetch } = mockFetch({ status: 502, raw: "<html>Bad gateway</html>" })
    await expect(createHttp({ baseUrl: "https://api.test", fetch })("GET", "/x")).rejects.toMatchObject({
      status: 502,
      message: "Requête refusée (HTTP 502)",
    })
  })

  it("signale un serveur injoignable avec le statut 0", async () => {
    const fetch = async () => {
      throw new TypeError("Failed to fetch")
    }
    await expect(createHttp({ baseUrl: "https://api.test", fetch })("GET", "/x")).rejects.toMatchObject({
      status: 0,
      message: "Impossible de joindre le serveur SecureVault",
    })
  })

  it("abandonne une requête trop longue", async () => {
    const fetch = (_url: string, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))
      })
    await expect(
      createHttp({ baseUrl: "https://api.test", fetch, timeoutMs: 20 })("GET", "/slow"),
    ).rejects.toMatchObject({ status: 0, message: expect.stringContaining("20 ms") })
  })
})

describe("normalizeBaseUrl", () => {
  it("retire les barres finales", () => {
    expect(normalizeBaseUrl("https://api.test///")).toBe("https://api.test")
  })
})
