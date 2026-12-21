import type { FetchLike } from "./http"
import type { VaultStorage } from "./storage"

export interface SecureVaultConfig {
  /** Clé publique du projet (dashboard SecureVault → Projet → Clés). */
  publicKey: string
  /** URL de l'API SecureVault, par exemple `https://api.mon-domaine.com`. */
  baseUrl: string
  /** Où conserver la session. Par défaut : `localStorage` dans le navigateur, mémoire ailleurs. */
  storage?: VaultStorage
  /** Clé de stockage de la session. Par défaut : `sv_user`. */
  storageKey?: string
  /** Implémentation de fetch à utiliser (tests, environnements spécifiques). */
  fetch?: FetchLike
  /** Délai maximal d'une requête, en millisecondes. Par défaut : 15 000. */
  timeoutMs?: number
}

export interface SignUpParams {
  firstName: string
  lastName: string
  email: string
  password: string
}

export interface SignInParams {
  email: string
  password: string
}

export interface VaultUser {
  email: string
  firstName: string
  lastName: string
  accessToken: string
  refreshToken: string
  tokenType?: string
  /** Durée de vie du jeton d'accès, en secondes. */
  expiresIn?: number
}

export interface OAuthCallbackResult {
  token: string
  email: string
  firstName: string
  lastName: string
}

export type OAuthProvider = "google" | "github"

export type AuthStateListener = (user: VaultUser | null) => void
