/** Vérifie une option obligatoire et renvoie une erreur explicite au développeur. */
export function requireString(value: unknown, name: string, owner: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${owner} : l'option « ${name} » est obligatoire.`)
  }
  return value.trim()
}

export function requireHttpUrl(value: unknown, owner: string): string {
  const url = requireString(value, "baseUrl", owner)
  if (!/^https?:\/\/[^/\s]+/i.test(url)) {
    throw new Error(`${owner} : « baseUrl » doit être une URL http(s), par exemple https://api.mon-domaine.com.`)
  }
  return url
}

export const isBrowser = (): boolean => typeof window !== "undefined" && typeof document !== "undefined"
