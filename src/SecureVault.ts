import { SecureVaultConfig, SignUpParams, SignInParams, VaultUser } from "./types"
import { VaultAuth } from "./auth"

export class SecureVault {
  private auth: VaultAuth
  private currentUser: VaultUser | null = null
  private baseUrl: string
  private publicKey: string

  constructor(config: SecureVaultConfig) {
    this.baseUrl = config.baseUrl || "https://api.securevault.com"
    this.publicKey = config.publicKey
    this.auth = new VaultAuth(config.publicKey, this.baseUrl)
  }

  async signUp(params: SignUpParams): Promise<VaultUser> {
    const user = await this.auth.signUp(params)
    this.currentUser = user
    this.saveSession(user)
    return user
  }

  async signIn(params: SignInParams): Promise<VaultUser> {
    const user = await this.auth.signIn(params)
    this.currentUser = user
    this.saveSession(user)
    return user
  }

  signOut(): void {
    this.currentUser = null
    if (typeof window !== "undefined") {
      localStorage.removeItem("sv_user")
    }
  }

  getUser(): VaultUser | null {
    if (this.currentUser) return this.currentUser
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("sv_user")
      if (stored) {
        this.currentUser = JSON.parse(stored)
        return this.currentUser
      }
    }
    return null
  }

  isSignedIn(): boolean {
    return this.getUser() !== null
  }

  async forgotPassword(email: string): Promise<void> {
    await this.auth.forgotPassword(email)
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await this.auth.resetPassword(token, newPassword)
  }

  signInWithGoogle(): void {
    this.auth.signInWithGoogle()
  }

  signInWithGithub(): void {
    this.auth.signInWithGithub()
  }

  handleOAuthCallback(): { token: string; email: string; firstName: string; lastName: string } | null {
    const result = this.auth.handleOAuthCallback()
    if (result) {
      const user: VaultUser = {
        email: result.email,
        firstName: result.firstName,
        lastName: result.lastName,
        accessToken: result.token,
        refreshToken: "",
      }
      this.currentUser = user
      this.saveSession(user)
    }
    return result
  }

  private saveSession(user: VaultUser): void {
    if (typeof window !== "undefined") {
      localStorage.setItem("sv_user", JSON.stringify(user))
    }
  }
}