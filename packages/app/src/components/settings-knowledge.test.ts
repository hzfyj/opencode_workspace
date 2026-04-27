import { describe, expect, test } from "bun:test"
import { parseHeaders, stringifyHeaders } from "./settings-knowledge-form"

describe("settings knowledge helpers", () => {
  test("parses one header per line", () => {
    expect(parseHeaders("Authorization: Bearer token\nX-Team: platform")).toEqual({
      Authorization: "Bearer token",
      "X-Team": "platform",
    })
  })

  test("ignores incomplete header lines", () => {
    expect(parseHeaders("broken\nEmpty:\n: value")).toBeUndefined()
  })

  test("stringifies headers for editing", () => {
    expect(stringifyHeaders({ Authorization: "Bearer token" })).toBe("Authorization: Bearer token")
  })
})
