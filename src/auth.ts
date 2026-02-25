import axios, { AxiosInstance } from "axios"
import { SignUpParams, SignInParams, VaultUser } from "./types"

export class VaultAuth {
  private client: AxiosInstance
  private publicKey: string
  private baseUrl: string

  constructor(publicKey: string, baseUrl: string) {
    this.publicKey = publicKey
    this.baseUrl = baseUrl
    this.client = axios.create({
      baseURL: `${baseUrl}/sdk/${publicKey}/auth`,
      headers: { "Content-Type": "application/json" },
    })
  }

  async signUp(params: SignUpParams): Promise<VaultUser> {
    const response = await this.client.post("/register", params)
    return response.data
  }

  async signIn(params: SignInParams): Promise<VaultUser> {
    const response = await this.client.post("/login", params)
    return response.data
  }

  async forgotPassword(email: string): Promise<void> {
    await this.client.post("/forgot-password", { email })
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await this.client.post("/reset-password", { token, newPassword })
  }

  signInWithGoogle(): void {
    window.location.href = `${this.baseUrl}/sdk/${this.publicKey}/oauth/google`
  }

  signInWithGithub(): void {
    window.location.href = `${this.baseUrl}/sdk/${this.publicKey}/oauth/github`
  }

  handleOAuthCallback(): { token: string; email: string; firstName: string; lastName: string } | null {
    if (typeof window === "undefined") return null

    const params = new URLSearchParams(window.location.search)
    const token = params.get("token")
    const email = params.get("email")
    const error = params.get("error")

    if (error || !token || !email) return null

    return {
      token,
      email,
      firstName: params.get("firstName") ?? "",
      lastName: params.get("lastName") ?? "",
    }
  }
}