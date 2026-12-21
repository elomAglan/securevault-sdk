// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SecureVault, VaultAdmin } from "../src"
import { makeJwt, mockFetch } from "./helpers"

const BASE = "https://api.test"
const vault = () => new SecureVault({ publicKey: "pk_123", baseUrl: BASE, fetch: mockFetch({}).fetch })

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, "", "/")
})

afterEach(() => vi.restoreAllMocks())

describe("navigateur", () => {
  it("utilise localStorage par défaut", () => {
    window.localStorage.setItem(
      "sv_user",
      JSON.stringify({ email: "a@b.c", firstName: "", lastName: "", accessToken: makeJwt(600), refreshToken: "" }),
    )
    expect(vault().getUser()?.email).toBe("a@b.c")
  })

  it("ouvre la session au retour OAuth et retire le jeton de l'URL", () => {
    const token = makeJwt(600)
    window.history.replaceState(
      null, "",
      `/auth/oauth/callback?token=${token}&email=ada%40example.com&firstName=Ada&lastName=Lovelace&next=%2Fapp#top`,
    )
    const v = vault()

    expect(v.handleOAuthCallback()).toEqual({ token, email: "ada@example.com", firstName: "Ada", lastName: "Lovelace" })
    expect(v.getAccessToken()).toBe(token)
    expect(window.location.search).toBe("?next=%2Fapp")
    expect(window.location.hash).toBe("#top")
    expect(window.location.href).not.toContain(token)
  })

  it("renvoie null et nettoie l'URL en cas d'erreur OAuth", () => {
    window.history.replaceState(null, "", "/auth/oauth/callback?error=oauth_failed")
    const v = vault()

    expect(v.handleOAuthCallback()).toBeNull()
    expect(v.isSignedIn()).toBe(false)
    expect(window.location.search).toBe("")
  })

  it("ne touche pas à une URL sans paramètre OAuth", () => {
    window.history.replaceState(null, "", "/page?x=1")
    const spy = vi.spyOn(window.history, "replaceState")
    expect(vault().handleOAuthCallback()).toBeNull()
    expect(spy).not.toHaveBeenCalled()
  })

  it("redirige vers le fournisseur OAuth", () => {
    const assign = vi.spyOn(window.location, "assign").mockImplementation(() => {})
    const v = vault()
    v.signInWithGoogle()
    v.signInWithGithub()
    expect(assign).toHaveBeenNthCalledWith(1, `${BASE}/sdk/pk_123/oauth/google`)
    expect(assign).toHaveBeenNthCalledWith(2, `${BASE}/sdk/pk_123/oauth/github`)
  })

  it("interdit VaultAdmin dans le navigateur par défaut", () => {
    expect(() => new VaultAdmin("sk_secret", BASE)).toThrow(/navigateur/)
    expect(() => new VaultAdmin("sk_secret", BASE, { dangerouslyAllowBrowser: true })).not.toThrow()
  })
})
