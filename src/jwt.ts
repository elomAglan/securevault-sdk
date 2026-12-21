/**
 * Lit la date d'expiration (`exp`, en secondes) d'un JWT, sans vérifier sa signature.
 * Sert uniquement à savoir si la session locale est périmée : la vérification réelle
 * se fait côté serveur (`VaultAdmin.verifyToken`).
 */
export function getTokenExpiry(token: string): number | null {
  const payload = token.split(".")[1]
  if (!payload) return null
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes)) as { exp?: unknown }
    return typeof claims.exp === "number" ? claims.exp : null
  } catch {
    return null
  }
}

/** Vrai si le jeton est expiré (avec une marge de sécurité). Un jeton sans `exp` lisible est considéré valide. */
export function isTokenExpired(token: string, leewaySeconds = 10, now = Date.now()): boolean {
  const exp = getTokenExpiry(token)
  if (exp === null) return false
  return exp * 1000 <= now + leewaySeconds * 1000
}
