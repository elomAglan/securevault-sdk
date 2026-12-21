import { describe, expect, it } from "vitest"
import { getTokenExpiry, isTokenExpired } from "../src/jwt"
import { makeJwt } from "./helpers"

describe("jwt", () => {
  it("lit la date d'expiration", () => {
    const token = makeJwt(60)
    expect(getTokenExpiry(token)).toBeGreaterThan(Date.now() / 1000)
  })

  it("détecte un jeton expiré ou sur le point d'expirer", () => {
    expect(isTokenExpired(makeJwt(-5))).toBe(true)
    expect(isTokenExpired(makeJwt(5))).toBe(true) // dans la marge de 10 s
    expect(isTokenExpired(makeJwt(600))).toBe(false)
  })

  it("considère valide un jeton sans exp ou illisible", () => {
    expect(isTokenExpired(makeJwt(null))).toBe(false)
    expect(isTokenExpired("pas-un-jwt")).toBe(false)
    expect(getTokenExpiry("a.%%%.c")).toBeNull()
  })

  it("décode les caractères UTF-8 du payload", () => {
    expect(getTokenExpiry(makeJwt(60, { name: "Élodie" }))).not.toBeNull()
  })
})
