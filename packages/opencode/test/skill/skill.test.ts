import { afterEach, expect, test } from "bun:test"
import { Effect } from "effect"
import fs from "fs/promises"
import path from "path"
import { provideInstance, tmpdir } from "../fixture/fixture"
import { Instance } from "../../src/project/instance"
import { Skill } from "../../src/skill"

function load<A>(dir: string, fn: (service: Skill.Interface) => Effect.Effect<A>) {
  return Effect.runPromise(provideInstance(dir)(Skill.Service.use(fn)).pipe(Effect.provide(Skill.defaultLayer)))
}

afterEach(async () => {
  delete process.env.OPENCODE_BUNDLED_SKILLS_DIR
  await Instance.disposeAll()
})

test("loads bundled skills from OPENCODE_BUNDLED_SKILLS_DIR", async () => {
  await using project = await tmpdir()
  await using bundled = await tmpdir({
    init: async (dir) => {
      await fs.mkdir(path.join(dir, "knowledge-rag"), { recursive: true })
      await Bun.write(
        path.join(dir, "knowledge-rag", "SKILL.md"),
        ["---", "name: knowledge-rag", "description: Uses a private knowledge base", "---", "", "# Skill"].join("\n"),
      )
    },
  })

  process.env.OPENCODE_BUNDLED_SKILLS_DIR = bundled.path

  const skills = await load(project.path, (service) => service.all())

  expect(skills.map((skill) => skill.name)).toContain("knowledge-rag")
  expect(skills.find((skill) => skill.name === "knowledge-rag")?.location).toInclude(bundled.path)
})

test("lets configured skill paths override bundled skills with the same name", async () => {
  await using project = await tmpdir()
  await using bundled = await tmpdir({
    init: async (dir) => {
      await fs.mkdir(path.join(dir, "knowledge-rag"), { recursive: true })
      await Bun.write(
        path.join(dir, "knowledge-rag", "SKILL.md"),
        ["---", "name: knowledge-rag", "description: Bundled knowledge", "---", "", "# Skill"].join("\n"),
      )
    },
  })
  await using configured = await tmpdir({
    init: async (dir) => {
      await fs.mkdir(path.join(dir, "knowledge-rag"), { recursive: true })
      await Bun.write(
        path.join(dir, "knowledge-rag", "SKILL.md"),
        ["---", "name: knowledge-rag", "description: Configured knowledge", "---", "", "# Skill"].join("\n"),
      )
    },
  })

  await Bun.write(
    path.join(project.path, "opencode.json"),
    JSON.stringify({ $schema: "https://opencode.ai/config.json", skills: { paths: [configured.path] } }),
  )
  process.env.OPENCODE_BUNDLED_SKILLS_DIR = bundled.path

  const skill = await load(project.path, (service) => service.get("knowledge-rag"))

  expect(skill?.description).toBe("Configured knowledge")
  expect(skill?.location).toInclude(configured.path)
})
