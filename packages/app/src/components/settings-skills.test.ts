import { describe, expect, test } from "bun:test"
import { skillSource } from "./settings-skills-source"

const skill = (location: string) => ({
  name: "knowledge-rag",
  description: "Use knowledge",
  location,
  content: "",
})

describe("settings skills helpers", () => {
  test("classifies bundled skills", () => {
    expect(skillSource(skill("C:\\app\\resources\\skills\\knowledge-rag\\SKILL.md"))).toBe("bundled")
  })

  test("classifies remote cached skills", () => {
    expect(skillSource(skill("/home/user/.cache/opencode/skills/example/SKILL.md"))).toBe("remote")
  })

  test("classifies project and global configured skills", () => {
    expect(skillSource(skill("/repo/.opencode/skills/example/SKILL.md"))).toBe("configured")
  })
})
