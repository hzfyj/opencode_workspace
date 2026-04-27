import { existsSync } from "node:fs"

export function resolveBundledSkillsDir(candidates: string[], exists: (path: string) => boolean = existsSync) {
  return candidates.find((candidate) => exists(candidate))
}
