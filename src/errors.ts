/**
 * Erreur levée par toutes les méthodes du SDK.
 *
 * - `status` : code HTTP renvoyé par l'API (0 si le serveur n'a pas pu être joint).
 * - `errors` : erreurs de validation par champ, quand l'API en fournit (ex. `{ email: "Email invalide" }`).
 */
export class VaultError extends Error {
  override readonly name = "VaultError"
  readonly status: number
  readonly errors?: Record<string, string>

  constructor(message: string, status: number, errors?: Record<string, string>) {
    super(message)
    this.status = status
    this.errors = errors
    Object.setPrototypeOf(this, VaultError.prototype)
  }
}

export function isVaultError(value: unknown): value is VaultError {
  return value instanceof VaultError
}
