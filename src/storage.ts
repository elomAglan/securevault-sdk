/** Stockage de la session : même interface que `localStorage`, pour pouvoir le remplacer. */
export interface VaultStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** Stockage en mémoire : la session disparaît au rechargement (utile côté serveur et en tests). */
export function memoryStorage(): VaultStorage {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  }
}

/** `localStorage` s'il est utilisable (navigateur), sinon un stockage en mémoire. */
export function defaultStorage(): VaultStorage {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const probe = "__sv_probe__"
      window.localStorage.setItem(probe, probe)
      window.localStorage.removeItem(probe)
      return window.localStorage
    }
  } catch {
    // localStorage indisponible (navigation privée, cookies bloqués…)
  }
  return memoryStorage()
}
