import axios, { AxiosInstance } from "axios"
import { SignUpParams, SignInParams, VaultUser } from "./types"

export class VaultAuth {
  private client: AxiosInstance
  private publicKey: string

  constructor(publicKey: string, baseUrl: string) {
    this.publicKey = publicKey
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
}