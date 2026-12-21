import { isBrowser, requireHttpUrl, requireString } from "./config"
import { createHttp, normalizeBaseUrl, type Request } from "./http"
import { isTokenExpired } from "./jwt"
import { defaultStorage, type VaultStorage } from "./storage"
import type {
  AuthStateListener,
  OAuthCallbackResult,
  OAuthProvider,
  SecureVaultConfig,
  SignInParams,
  SignUpParams,
  VaultUser,
} from "./types"

const DEFAULT_STORAGE_KEY = "sv_user"
const OAUTH_PARAMS = ["token", "email", "firstName", "lastName", "error"]

/**
 * Client SecureVault pour les applications (navigateur ou serveur).
 * N'utilise que la clé **publique** du projet : il peut être inclus sans risque dans le code front.
 */
export class SecureVault {
  private readonly baseUrl: string
  private readonly publicKey: string
  private readonly request: Request
  private readonly storage: VaultStorage
  private readonly storageKey: string
  private readonly listeners = new Set<AuthStateListener>()
  private currentUser: VaultUser | null = null

  constructor(config: SecureVaultConfig) {
    if (!config || typeof config !== "object") {
      throw new Error("SecureVault : une configuration { publicKey, baseUrl } est obligatoire.")
    }
    this.publicKey = requireString(config.publicKey, "publicKey", "SecureVault")
    this.baseUrl = normalizeBaseUrl(requireHttpUrl(config.baseUrl, "SecureVault"))
    this.storage = config.storage ?? defaultStorage()
    this.storageKey = config.storageKey ?? DEFAULT_STORAGE_KEY
    this.request = createHttp({
      baseUrl: `${this.baseUrl}/sdk/${encodeURIComponent(this.publicKey)}/auth`,
      fetch: config.fetch,
      timeoutMs: config.timeoutMs,
    })
  }

  // ===================== EMAIL + MOT DE PASSE =====================

  /** Crée un compte et ouvre la session. */
  async signUp(params: SignUpParams): Promise<VaultUser> {
    const user = await this.request<VaultUser>("POST", "/register", params)
    this.setSession(user)
    return user
  }

  /** Connecte un utilisateur existant et ouvre la session. */
  async signIn(params: SignInParams): Promise<VaultUser> {
    const user = await this.request<VaultUser>("POST", "/login", params)
    this.setSession(user)
    return user
  }

  /** Ferme la session locale. */
  signOut(): void {
    this.setSession(null)
  }

  /** Envoie l'email de réinitialisation du mot de passe. */
  async forgotPassword(email: string): Promise<void> {
    await this.request("POST", "/forgot-password", { email })
  }

  /** Définit un nouveau mot de passe à partir du jeton reçu par email. */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await this.request("POST", "/reset-password", { token, newPassword })
  }

  // ===================== SESSION =====================

  /** Utilisateur connecté, ou `null`. Une session expirée est automatiquement fermée. */
  getUser(): VaultUser | null {
    const user = this.currentUser ?? this.loadSession()
    if (user && isTokenExpired(user.accessToken)) {
      this.setSession(null)
      return null
    }
    this.currentUser = user
    return user
  }

  /** Jeton d'accès à envoyer à votre propre backend (`Authorization: Bearer …`), ou `null`. */
  getAccessToken(): string | null {
    return this.getUser()?.accessToken ?? null
  }

  isSignedIn(): boolean {
    return this.getUser() !== null
  }

  /**
   * Appelle `listener` à chaque connexion ou déconnexion.
   * @returns une fonction pour se désabonner.
   */
  onAuthStateChange(listener: AuthStateListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  // ===================== OAUTH =====================

  /** URL de démarrage de la connexion Google ou GitHub. */
  getOAuthUrl(provider: OAuthProvider): string {
    return `${this.baseUrl}/sdk/${encodeURIComponent(this.publicKey)}/oauth/${provider}`
  }

  signInWithGoogle(): void {
    this.redirectTo(this.getOAuthUrl("google"))
  }

  signInWithGithub(): void {
    this.redirectTo(this.getOAuthUrl("github"))
  }

  /**
   * À appeler sur la page de retour OAuth (`/auth/oauth/callback`).
   * Ouvre la session si l'URL contient un jeton, puis retire le jeton de l'URL
   * (historique du navigateur, en-tête Referer).
   * @returns les informations de l'utilisateur, ou `null` en cas d'échec ou d'annulation.
   */
  handleOAuthCallback(): OAuthCallbackResult | null {
    if (!isBrowser()) return null

    const url = new URL(window.location.href)
    const params = url.searchParams
    const token = params.get("token")
    const email = params.get("email")
    const error = params.get("error")
    const firstName = params.get("firstName") ?? ""
    const lastName = params.get("lastName") ?? ""

    if (OAUTH_PARAMS.some((p) => params.has(p))) {
      OAUTH_PARAMS.forEach((p) => params.delete(p))
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash)
    }

    if (error || !token || !email) return null

    const result: OAuthCallbackResult = { token, email, firstName, lastName }

    this.setSession({
      email: result.email,
      firstName: result.firstName,
      lastName: result.lastName,
      accessToken: result.token,
      refreshToken: "",
    })
    return result
  }

  // ===================== INTERNE =====================

  private redirectTo(url: string): void {
    if (!isBrowser()) {
      throw new Error("SecureVault : la connexion OAuth doit être lancée depuis un navigateur. Utilisez getOAuthUrl() côté serveur.")
    }
    window.location.assign(url)
  }

  private setSession(user: VaultUser | null): void {
    this.currentUser = user
    try {
      if (user) this.storage.setItem(this.storageKey, JSON.stringify(user))
      else this.storage.removeItem(this.storageKey)
    } catch {
      // Stockage plein ou indisponible : la session reste en mémoire.
    }
    this.listeners.forEach((listener) => listener(user))
  }

  private loadSession(): VaultUser | null {
    try {
      const raw = this.storage.getItem(this.storageKey)
      if (!raw) return null
      const parsed = JSON.parse(raw) as Partial<VaultUser>
      if (typeof parsed?.accessToken === "string" && typeof parsed.email === "string") {
        return parsed as VaultUser
      }
    } catch {
      // Session corrompue : ignorée puis supprimée ci-dessous.
    }
    try {
      this.storage.removeItem(this.storageKey)
    } catch {
      /* rien à faire */
    }
    return null
  }
}
