import axios, { AxiosInstance } from "axios"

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

export class VaultAdmin {
  private client: AxiosInstance

  constructor(secretKey: string, baseUrl: string) {
    this.client = axios.create({
      baseURL: `${baseUrl}/sdk/admin`,
      headers: {
        "Content-Type": "application/json",
        "X-Secret-Key": secretKey,
      },
    })
  }

  async getUsers(): Promise<AdminUser[]> {
    const response = await this.client.get("/users")
    return response.data
  }

  async deleteUser(email: string): Promise<void> {
    await this.client.delete(`/users/${email}`)
  }

  async disableUser(email: string): Promise<void> {
    await this.client.patch(`/users/${email}/disable`)
  }

  async enableUser(email: string): Promise<void> {
    await this.client.patch(`/users/${email}/enable`)
  }

  async verifyToken(token: string): Promise<TokenVerification> {
    const response = await this.client.post("/verify-token", { token })
    return response.data
  }
}