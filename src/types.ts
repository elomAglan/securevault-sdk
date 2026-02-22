export interface SecureVaultConfig {
  publicKey: string
  baseUrl?: string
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
}