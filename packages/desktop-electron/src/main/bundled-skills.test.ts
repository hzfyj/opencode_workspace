import { describe, expect, test } from "bun:test"
import { resolveBundledSkillsDir } from "./bundled-skills"

describe("bundled skills", () => {
  test("uses the first existing candidate", () => {
    expect(resolveBundledSkillsDir(["missing", "resources/skills"], (path) => path === "resources/skills")).toBe(
      "resources/skills",
    )
  })

  test("returns undefined when no candidate exists", () => {
    expect(resolveBundledSkillsDir(["missing"], () => false)).toBeUndefined()
  })
})
