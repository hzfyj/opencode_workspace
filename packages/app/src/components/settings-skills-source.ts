export type SkillSource = "bundled" | "remote" | "configured" | "discovered"

export const skillSource = (skill: { location: string }): SkillSource => {
  const normalized = skill.location.replaceAll("\\", "/").toLowerCase()
  if (normalized.includes("/resources/skills/")) return "bundled"
  if (normalized.includes("/.cache/opencode/skills/") || normalized.includes("/cache/opencode/skills/")) return "remote"
  if (normalized.includes("/.opencode/") || normalized.includes("/.agents/") || normalized.includes("/.claude/")) {
    return "configured"
  }
  return "discovered"
}

export const skillSourceKey = (item: SkillSource) => {
  if (item === "bundled") return "settings.skills.source.bundled"
  if (item === "remote") return "settings.skills.source.remote"
  if (item === "configured") return "settings.skills.source.configured"
  return "settings.skills.source.discovered"
}
