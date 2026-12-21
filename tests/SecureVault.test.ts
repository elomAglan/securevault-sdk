import { describe, expect, it, vi } from "vitest"
import { SecureVault, VaultError, memoryStorage, type VaultStorage } from "../src"
import { makeJwt, mockFetch, sampleUser } from "./helpers"

const BASE = "https://api.test"

function createVault(fetch = mockFetch({ body: sampleUser() }).fetch, storage: VaultStorage = memoryStorage()) {
  return new SecureVault({ publicKey: "pk_123", baseUrl: BASE, fetch, storage })
}

describe("SecureVault — configuration", () => {
  it("exige publicKey et baseUrl", () => {
    // @ts-expect-error configuration absente
    expect(() => new SecureVault()).toThrow(/configuration/)
    // @ts-expect-error baseUrl absente
    expect(() => new SecureVault({ publicKey: "pk" })).toThrow(/baseUrl/)
    expect(() => new SecureVault({ publicKey: "", baseUrl: BASE })).toThrow(/publicKey/)
  })

  it("refuse une baseUrl qui n'est pas http(s)", () => {
    expect(() => new SecureVault({ publicKey: "pk", baseUrl: "api.test" })).toThrow(/http/)
    expect(() => new SecureVault({ publicKey: "pk", baseUrl: "ftp://api.test" })).toThrow(/http/)
  })
})

describe("SecureVault — authentification", () => {
  it("connecte l'utilisateur et enregistre la session", async () => {
    const user = sampleUser()
    const { fetch, calls } = mockFetch({ body: user })
    const storage = memoryStorage()
    const vault = createVault(fetch, storage)

    await expect(vault.signIn({ email: user.email, password: "secret123" })).resolves.toEqual(user)

    expect(calls[0]).toMatchObject({
      url: `${BASE}/sdk/pk_123/auth/login`,
      method: "POST",
      body: { email: user.email, password: "secret123" },
    })
    expect(vault.isSignedIn()).toBe(true)
    expect(vault.getAccessToken()).toBe(user.accessToken)
    expect(JSON.parse(storage.getItem("sv_user")!)).toEqual(user)
  })

  it("inscrit un utilisateur", async () => {
    const { fetch, calls } = mockFetch({ body: sampleUser() })
    const vault = createVault(fetch)
    const params = { firstName: "Ada", lastName: "Lovelace", email: "user@example.com", password: "secret123" }

    await vault.signUp(params)

    expect(calls[0]).toMatchObject({ url: `${BASE}/sdk/pk_123/auth/register`, body: params })
    expect(vault.getUser()?.email).toBe("user@example.com")
  })

  it("propage les erreurs de l'API sans ouvrir de session", async () => {
    const { fetch } = mockFetch({ status: 401, body: { status: 401, message: "Identifiants invalides" } })
    const vault = createVault(fetch)

    const error = await vault.signIn({ email: "x@example.com", password: "bad" }).catch((e) => e)

    expect(error).toBeInstanceOf(VaultError)
    expect(error).toMatchObject({ status: 401, message: "Identifiants invalides" })
    expect(vault.isSignedIn()).toBe(false)
  })

  it("encode la clé publique dans l'URL", async () => {
    const { fetch, calls } = mockFetch({ body: sampleUser() })
    await new SecureVault({ publicKey: "pk/../admin", baseUrl: `${BASE}/`, fetch, storage: memoryStorage() })
      .signIn({ email: "a@b.c", password: "x" })
    expect(calls[0].url).toBe(`${BASE}/sdk/pk%2F..%2Fadmin/auth/login`)
  })

  it("envoie les demandes de réinitialisation du mot de passe", async () => {
    const { fetch, calls } = mockFetch({ body: { message: "ok" } })
    const vault = createVault(fetch)

    await vault.forgotPassword("user@example.com")
    await vault.resetPassword("reset-token", "NewPassword1!")

    expect(calls[0]).toMatchObject({ url: `${BASE}/sdk/pk_123/auth/forgot-password`, body: { email: "user@example.com" } })
    expect(calls[1]).toMatchObject({
      url: `${BASE}/sdk/pk_123/auth/reset-password`,
      body: { token: "reset-token", newPassword: "NewPassword1!" },
    })
  })
})

describe("SecureVault — session", () => {
  it("restaure la session depuis le stockage", async () => {
    const storage = memoryStorage()
    await createVault(undefined, storage).signIn({ email: "user@example.com", password: "x" })

    expect(createVault(undefined, storage).getUser()?.email).toBe("user@example.com")
  })

  it("ferme automatiquement une session expirée", () => {
    const storage = memoryStorage()
    storage.setItem("sv_user", JSON.stringify(sampleUser(-60)))
    const vault = createVault(undefined, storage)
    const listener = vi.fn()
    vault.onAuthStateChange(listener)

    expect(vault.getUser()).toBeNull()
    expect(storage.getItem("sv_user")).toBeNull()
    expect(listener).toHaveBeenCalledWith(null)
  })

  it("ignore et supprime une session corrompue", () => {
    const storage = memoryStorage()
    storage.setItem("sv_user", "{pas du json")
    expect(createVault(undefined, storage).getUser()).toBeNull()
    expect(storage.getItem("sv_user")).toBeNull()

    storage.setItem("sv_user", JSON.stringify({ foo: "bar" }))
    expect(createVault(undefined, storage).getUser()).toBeNull()
  })

  it("utilise la clé de stockage personnalisée", async () => {
    const storage = memoryStorage()
    const vault = new SecureVault({
      publicKey: "pk", baseUrl: BASE, storage, storageKey: "my_app",
      fetch: mockFetch({ body: sampleUser() }).fetch,
    })
    await vault.signIn({ email: "a@b.c", password: "x" })
    expect(storage.getItem("my_app")).not.toBeNull()
    expect(storage.getItem("sv_user")).toBeNull()
  })

  it("notifie les abonnés à la connexion et à la déconnexion", async () => {
    const vault = createVault()
    const listener = vi.fn()
    const unsubscribe = vault.onAuthStateChange(listener)

    await vault.signIn({ email: "user@example.com", password: "x" })
    vault.signOut()
    unsubscribe()
    await vault.signIn({ email: "user@example.com", password: "x" })

    expect(listener).toHaveBeenCalledTimes(2)
    expect(listener.mock.calls[0][0]).toMatchObject({ email: "user@example.com" })
    expect(listener.mock.calls[1][0]).toBeNull()
    expect(vault.isSignedIn()).toBe(true)
  })

  it("survit à un stockage qui échoue", async () => {
    const broken: VaultStorage = {
      getItem: () => { throw new Error("denied") },
      setItem: () => { throw new Error("quota") },
      removeItem: () => { throw new Error("denied") },
    }
    const vault = createVault(undefined, broken)
    await vault.signIn({ email: "user@example.com", password: "x" })
    expect(vault.isSignedIn()).toBe(true)
    vault.signOut()
    expect(vault.isSignedIn()).toBe(false)
  })

  it("accepte un jeton sans date d'expiration", () => {
    const storage = memoryStorage()
    storage.setItem("sv_user", JSON.stringify({ ...sampleUser(), accessToken: makeJwt(null) }))
    expect(createVault(undefined, storage).isSignedIn()).toBe(true)
  })
})

describe("SecureVault — OAuth hors navigateur", () => {
  it("fournit les URLs de démarrage", () => {
    const vault = createVault()
    expect(vault.getOAuthUrl("google")).toBe(`${BASE}/sdk/pk_123/oauth/google`)
    expect(vault.getOAuthUrl("github")).toBe(`${BASE}/sdk/pk_123/oauth/github`)
  })

  it("refuse la redirection côté serveur et ignore le callback", () => {
    const vault = createVault()
    expect(() => vault.signInWithGoogle()).toThrow(/navigateur/)
    expect(vault.handleOAuthCallback()).toBeNull()
  })
})
