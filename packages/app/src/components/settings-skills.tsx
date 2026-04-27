import type { AppSkillsResponse, Config } from "@opencode-ai/sdk/v2/client"
import { Button } from "@opencode-ai/ui/button"
import { Icon } from "@opencode-ai/ui/icon"
import { IconButton } from "@opencode-ai/ui/icon-button"
import { Tag } from "@opencode-ai/ui/tag"
import { TextField } from "@opencode-ai/ui/text-field"
import { showToast } from "@opencode-ai/ui/toast"
import { createMemo, For, onMount, Show, type Component } from "solid-js"
import { createStore } from "solid-js/store"
import { useGlobalSDK } from "@/context/global-sdk"
import { useGlobalSync } from "@/context/global-sync"
import { useLanguage } from "@/context/language"
import { SettingsList } from "./settings-list"
import { skillSource, skillSourceKey } from "./settings-skills-source"

type SkillInfo = AppSkillsResponse[number]

export const SettingsSkills: Component = () => {
  const globalSDK = useGlobalSDK()
  const globalSync = useGlobalSync()
  const language = useLanguage()
  const [state, setState] = createStore({
    loading: false,
    saving: false,
    skills: [] as SkillInfo[],
    url: "",
    path: "",
  })

  const refresh = async () => {
    setState("loading", true)
    await globalSDK.client.app
      .skills()
      .then((result) => setState("skills", result.data ?? []))
      .catch((err: unknown) => {
        showToast({
          variant: "error",
          title: language.t("common.requestFailed"),
          description: err instanceof Error ? err.message : String(err),
        })
      })
      .finally(() => setState("loading", false))
  }

  onMount(() => void refresh())

  const urls = createMemo(() => globalSync.data.config.skills?.urls ?? [])
  const paths = createMemo(() => globalSync.data.config.skills?.paths ?? [])
  const grouped = createMemo(() =>
    state.skills
      .map((skill) => ({ skill, source: skillSource(skill) }))
      .toSorted((a, b) => a.skill.name.localeCompare(b.skill.name)),
  )

  const updateSkills = async (skills: NonNullable<Config["skills"]>) => {
    const before = globalSync.data.config.skills
    setState("saving", true)
    globalSync.set("config", "skills", skills)
    await globalSync
      .updateConfig({ skills })
      .then(refresh)
      .catch((err: unknown) => {
        globalSync.set("config", "skills", before)
        showToast({
          variant: "error",
          title: language.t("settings.skills.toast.updateFailed.title"),
          description: err instanceof Error ? err.message : String(err),
        })
      })
      .finally(() => setState("saving", false))
  }

  const addUrl = async () => {
    const value = state.url.trim()
    if (!value) return
    if (!URL.canParse(value)) {
      showToast({ variant: "error", title: language.t("settings.skills.toast.invalidUrl.title") })
      return
    }
    await updateSkills({
      ...globalSync.data.config.skills,
      urls: urls().includes(value) ? urls() : [...urls(), value],
    }).then(() => setState("url", ""))
  }

  const addPath = async () => {
    const value = state.path.trim()
    if (!value) return
    await updateSkills({
      ...globalSync.data.config.skills,
      paths: paths().includes(value) ? paths() : [...paths(), value],
    }).then(() => setState("path", ""))
  }

  const removeUrl = (value: string) =>
    updateSkills({
      ...globalSync.data.config.skills,
      urls: urls().filter((item) => item !== value),
    })

  const removePath = (value: string) =>
    updateSkills({
      ...globalSync.data.config.skills,
      paths: paths().filter((item) => item !== value),
    })

  return (
    <div class="flex flex-col h-full overflow-y-auto no-scrollbar px-4 pb-10 sm:px-10 sm:pb-10">
      <div class="sticky top-0 z-10 bg-[linear-gradient(to_bottom,var(--surface-stronger-non-alpha)_calc(100%_-_24px),transparent)]">
        <div class="flex flex-col gap-1 pt-6 pb-8 max-w-[720px]">
          <h2 class="text-16-medium text-text-strong">{language.t("settings.skills.title")}</h2>
          <p class="text-13-regular text-text-weak">{language.t("settings.skills.description")}</p>
        </div>
      </div>

      <div class="flex flex-col gap-8 max-w-[720px]">
        <div class="flex flex-col gap-1">
          <h3 class="text-14-medium text-text-strong pb-2">{language.t("settings.skills.section.available")}</h3>
          <SettingsList>
            <Show
              when={grouped().length > 0}
              fallback={
                <div class="py-4 text-14-regular text-text-weak">
                  {state.loading ? language.t("common.loading") : language.t("settings.skills.empty")}
                </div>
              }
            >
              <For each={grouped()}>
                {(item) => (
                  <div class="flex flex-wrap items-center justify-between gap-4 py-3 border-b border-border-weak-base last:border-none">
                    <div class="flex flex-col min-w-0">
                      <div class="flex items-center gap-2 min-w-0">
                        <Icon name="brain" class="size-5 shrink-0 icon-strong-base" />
                        <span class="text-14-medium text-text-strong truncate">{item.skill.name}</span>
                        <Tag>{language.t(skillSourceKey(item.source))}</Tag>
                      </div>
                      <span class="text-12-regular text-text-weak truncate pl-7">{item.skill.description}</span>
                    </div>
                    <span class="text-11-regular text-text-weaker truncate max-w-[260px]">{item.skill.location}</span>
                  </div>
                )}
              </For>
            </Show>
          </SettingsList>
        </div>

        <div class="flex flex-col gap-1">
          <h3 class="text-14-medium text-text-strong pb-2">{language.t("settings.skills.section.remote")}</h3>
          <SettingsList>
            <For each={urls()}>
              {(item) => (
                <div class="flex items-center justify-between gap-3 py-3 border-b border-border-weak-base last:border-none">
                  <span class="text-14-regular text-text-strong truncate">{item}</span>
                  <IconButton
                    icon="trash"
                    variant="ghost"
                    disabled={state.saving}
                    onClick={() => void removeUrl(item)}
                    aria-label={language.t("settings.skills.action.removeUrl")}
                  />
                </div>
              )}
            </For>
            <div class="flex items-start gap-2 py-3">
              <div class="flex-1">
                <TextField
                  label={language.t("settings.skills.field.url")}
                  hideLabel
                  placeholder={language.t("settings.skills.field.urlPlaceholder")}
                  value={state.url}
                  onChange={(value) => setState("url", value)}
                />
              </div>
              <Button type="button" size="large" icon="plus-small" disabled={state.saving} onClick={() => void addUrl()}>
                {language.t("settings.skills.action.addUrl")}
              </Button>
            </div>
          </SettingsList>
        </div>

        <div class="flex flex-col gap-1">
          <h3 class="text-14-medium text-text-strong pb-2">{language.t("settings.skills.section.local")}</h3>
          <SettingsList>
            <For each={paths()}>
              {(item) => (
                <div class="flex items-center justify-between gap-3 py-3 border-b border-border-weak-base last:border-none">
                  <span class="text-14-regular text-text-strong truncate">{item}</span>
                  <IconButton
                    icon="trash"
                    variant="ghost"
                    disabled={state.saving}
                    onClick={() => void removePath(item)}
                    aria-label={language.t("settings.skills.action.removePath")}
                  />
                </div>
              )}
            </For>
            <div class="flex items-start gap-2 py-3">
              <div class="flex-1">
                <TextField
                  label={language.t("settings.skills.field.path")}
                  hideLabel
                  placeholder={language.t("settings.skills.field.pathPlaceholder")}
                  value={state.path}
                  onChange={(value) => setState("path", value)}
                />
              </div>
              <Button
                type="button"
                size="large"
                icon="plus-small"
                disabled={state.saving}
                onClick={() => void addPath()}
              >
                {language.t("settings.skills.action.addPath")}
              </Button>
            </div>
          </SettingsList>
        </div>
      </div>
    </div>
  )
}
