import { isBrowser, requireHttpUrl, requireString } from "./config"
import { createHttp, normalizeBaseUrl, type FetchLike, type Request } from "./http"

export interface AdminUser {
  id: number
  firstName: string
  lastName: string
  email: string
  enabled: boolean
  createdAt: string
}

export interface TokenVerification {
  valid: boolean
  email?: string
  expired?: boolean
  error?: string
}

export interface PageParams {
  page?: number
  size?: number
}

export interface SearchUsersParams extends PageParams {
  query?: string
}

export interface PagedUsers {
  users: AdminUser[]
  totalElements: number
  totalPages: number
  currentPage: number
}

export interface AdminSession {
  id: number
  email: string
  ipAddress: string | null
  userAgent: string | null
  active: boolean
  createdAt: string
}

export interface PagedSessions {
  sessions: AdminSession[]
  totalElements: number
  totalPages: number
  currentPage: number
}

export interface VaultAdminOptions {
  fetch?: FetchLike
  timeoutMs?: number
  /**
   * Autorise l'utilisation dans un navigateur. **À éviter** : la clé secrète
   * serait visible par tous les visiteurs et donnerait un accès total au projet.
   */
  dangerouslyAllowBrowser?: boolean
}

/**
 * Administration d'un projet SecureVault avec sa clé **secrète**.
 * À utiliser uniquement côté serveur (Node.js, routes API, fonctions serverless).
 */
export class VaultAdmin {
  private readonly request: Request

  constructor(secretKey: string, baseUrl: string, options: VaultAdminOptions = {}) {
    const key = requireString(secretKey, "secretKey", "VaultAdmin")
    const url = normalizeBaseUrl(requireHttpUrl(baseUrl, "VaultAdmin"))

    if (isBrowser() && !options.dangerouslyAllowBrowser) {
      throw new Error(
        "VaultAdmin : la clé secrète ne doit jamais être utilisée dans un navigateur. " +
          "Appelez VaultAdmin depuis votre serveur.",
      )
    }

    this.request = createHttp({
      baseUrl: `${url}/sdk/admin`,
      headers: { "X-Secret-Key": key },
      fetch: options.fetch,
      timeoutMs: options.timeoutMs,
    })
  }

  // ===================== UTILISATEURS =====================

  /** Tous les utilisateurs du projet. Pour de gros volumes, préférez `searchUsers`. */
  getUsers(): Promise<AdminUser[]> {
    return this.request<AdminUser[]>("GET", "/users")
  }

  /** Recherche paginée (nom ou email). `page` commence à 0. */
  searchUsers({ query = "", page = 0, size = 10 }: SearchUsersParams = {}): Promise<PagedUsers> {
    const qs = new URLSearchParams({ query, page: String(page), size: String(size) })
    return this.request<PagedUsers>("GET", `/users/search?${qs}`)
  }

  async deleteUser(email: string): Promise<void> {
    await this.request("DELETE", `/users/${encodeURIComponent(email)}`)
  }

  async disableUser(email: string): Promise<void> {
    await this.request("PATCH", `/users/${encodeURIComponent(email)}/disable`)
  }

  async enableUser(email: string): Promise<void> {
    await this.request("PATCH", `/users/${encodeURIComponent(email)}/enable`)
  }

  // ===================== JETONS =====================

  /**
   * Vérifie un jeton d'accès envoyé par votre front : signature, expiration,
   * appartenance au projet et compte actif.
   */
  verifyToken(token: string): Promise<TokenVerification> {
    return this.request<TokenVerification>("POST", "/verify-token", { token })
  }

  // ===================== SESSIONS =====================

  getSessions({ page = 0, size = 10 }: PageParams = {}): Promise<PagedSessions> {
    const qs = new URLSearchParams({ page: String(page), size: String(size) })
    return this.request<PagedSessions>("GET", `/sessions?${qs}`)
  }

  async revokeSession(sessionId: number): Promise<void> {
    await this.request("DELETE", `/sessions/${encodeURIComponent(String(sessionId))}`)
  }
}
