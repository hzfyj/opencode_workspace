import type { Config, McpRemoteConfig, McpStatus } from "@opencode-ai/sdk/v2/client"
import { Button } from "@opencode-ai/ui/button"
import { Icon } from "@opencode-ai/ui/icon"
import { IconButton } from "@opencode-ai/ui/icon-button"
import { Switch } from "@opencode-ai/ui/switch"
import { Tag } from "@opencode-ai/ui/tag"
import { TextField } from "@opencode-ai/ui/text-field"
import { showToast } from "@opencode-ai/ui/toast"
import { createMemo, For, onMount, Show, type Component } from "solid-js"
import { createStore } from "solid-js/store"
import { useGlobalSDK } from "@/context/global-sdk"
import { useGlobalSync } from "@/context/global-sync"
import { useLanguage } from "@/context/language"
import { parseHeaders, stringifyHeaders } from "./settings-knowledge-form"
import { SettingsList } from "./settings-list"

type McpEntry = NonNullable<Config["mcp"]>[string]

const statusLabels = {
  connected: "mcp.status.connected",
  failed: "mcp.status.failed",
  needs_auth: "mcp.status.needs_auth",
  needs_client_registration: "mcp.status.needs_client_registration",
  disabled: "mcp.status.disabled",
} as const

const emptyForm = {
  editing: "",
  name: "",
  url: "",
  headers: "",
  timeout: "",
  oauth: true,
}

const isRemote = (entry: McpEntry | undefined): entry is McpRemoteConfig => {
  return typeof entry === "object" && entry !== null && "type" in entry && entry.type === "remote"
}

const statusTone = (status?: McpStatus["status"]) => {
  if (status === "connected") return "bg-icon-success-base"
  if (status === "failed") return "bg-icon-critical-base"
  if (status === "needs_auth" || status === "needs_client_registration") return "bg-icon-warning-base"
  return "bg-border-weak-base"
}

export const SettingsKnowledge: Component = () => {
  const globalSDK = useGlobalSDK()
  const globalSync = useGlobalSync()
  const language = useLanguage()
  const [state, setState] = createStore({
    loading: false,
    saving: false,
    authenticating: "",
    status: {} as Record<string, McpStatus>,
    form: { ...emptyForm },
  })

  const mcp = createMemo(() => globalSync.data.config.mcp ?? {})
  const knowledgeServers = createMemo(() =>
    Object.entries(mcp())
      .filter((item): item is [string, McpRemoteConfig] => isRemote(item[1]))
      .toSorted((a, b) => a[0].localeCompare(b[0])),
  )

  const refreshStatus = async () => {
    setState("loading", true)
    await globalSDK.client.mcp
      .status()
      .then((result) => setState("status", result.data ?? {}))
      .catch((err: unknown) => {
        showToast({
          variant: "error",
          title: language.t("common.requestFailed"),
          description: err instanceof Error ? err.message : String(err),
        })
      })
      .finally(() => setState("loading", false))
  }

  onMount(() => void refreshStatus())

  const updateMcp = async (next: NonNullable<Config["mcp"]>) => {
    const before = globalSync.data.config.mcp
    setState("saving", true)
    globalSync.set("config", "mcp", next)
    await globalSync
      .updateConfig({ mcp: next })
      .then(refreshStatus)
      .catch((err: unknown) => {
        globalSync.set("config", "mcp", before)
        showToast({
          variant: "error",
          title: language.t("settings.knowledge.toast.updateFailed.title"),
          description: err instanceof Error ? err.message : String(err),
        })
      })
      .finally(() => setState("saving", false))
  }

  const save = async () => {
    const name = state.form.name.trim()
    const url = state.form.url.trim()
    if (!name) {
      showToast({ variant: "error", title: language.t("settings.knowledge.toast.nameRequired.title") })
      return
    }
    if (!URL.canParse(url)) {
      showToast({ variant: "error", title: language.t("settings.knowledge.toast.invalidUrl.title") })
      return
    }

    const timeout = state.form.timeout.trim()
    if (timeout && (!Number.isInteger(Number(timeout)) || Number(timeout) <= 0)) {
      showToast({ variant: "error", title: language.t("settings.knowledge.toast.invalidTimeout.title") })
      return
    }

    const next = { ...mcp() }
    const headers = parseHeaders(state.form.headers)
    if (state.form.editing && state.form.editing !== name) delete next[state.form.editing]
    next[name] = {
      type: "remote",
      url,
      enabled: true,
      ...(headers ? { headers } : {}),
      ...(state.form.oauth ? {} : { oauth: false as const }),
      ...(timeout ? { timeout: Number(timeout) } : {}),
    }
    await updateMcp(next).then(() => setState("form", { ...emptyForm }))
  }

  const edit = (name: string, entry: McpRemoteConfig) => {
    setState("form", {
      editing: name,
      name,
      url: entry.url,
      headers: stringifyHeaders(entry.headers),
      timeout: entry.timeout ? String(entry.timeout) : "",
      oauth: entry.oauth !== false,
    })
  }

  const remove = (name: string) => {
    const next = { ...mcp() }
    delete next[name]
    return updateMcp(next)
  }

  const toggle = (name: string, entry: McpRemoteConfig) => {
    return updateMcp({
      ...mcp(),
      [name]: { ...entry, enabled: entry.enabled === false },
    })
  }

  const authenticate = async (name: string) => {
    setState("authenticating", name)
    await globalSDK.client.mcp.auth
      .authenticate({ name })
      .then(refreshStatus)
      .catch((err: unknown) => {
        showToast({
          variant: "error",
          title: language.t("common.requestFailed"),
          description: err instanceof Error ? err.message : String(err),
        })
      })
      .finally(() => setState("authenticating", ""))
  }

  return (
    <div class="flex flex-col h-full overflow-y-auto no-scrollbar px-4 pb-10 sm:px-10 sm:pb-10">
      <div class="sticky top-0 z-10 bg-[linear-gradient(to_bottom,var(--surface-stronger-non-alpha)_calc(100%_-_24px),transparent)]">
        <div class="flex flex-col gap-1 pt-6 pb-8 max-w-[720px]">
          <h2 class="text-16-medium text-text-strong">{language.t("settings.knowledge.title")}</h2>
          <p class="text-13-regular text-text-weak">{language.t("settings.knowledge.description")}</p>
        </div>
      </div>

      <div class="flex flex-col gap-8 max-w-[720px]">
        <div class="flex flex-col gap-1">
          <h3 class="text-14-medium text-text-strong pb-2">{language.t("settings.knowledge.section.servers")}</h3>
          <SettingsList>
            <Show
              when={knowledgeServers().length > 0}
              fallback={
                <div class="py-4 text-14-regular text-text-weak">
                  {state.loading ? language.t("common.loading") : language.t("settings.knowledge.empty")}
                </div>
              }
            >
              <For each={knowledgeServers()}>
                {([name, entry]) => {
                  const current = () => state.status[name]
                  const label = () => language.t(statusLabels[current()?.status ?? "disabled"])
                  const error = () => {
                    const item = current()
                    return item?.status === "failed" || item?.status === "needs_client_registration"
                      ? item.error
                      : undefined
                  }
                  return (
                    <div class="flex flex-col gap-3 py-3 border-b border-border-weak-base last:border-none">
                      <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-2 min-w-0">
                          <div class={`size-1.5 rounded-full shrink-0 ${statusTone(current()?.status)}`} />
                          <Icon name="mcp" class="size-5 shrink-0 icon-strong-base" />
                          <span class="text-14-medium text-text-strong truncate">{name}</span>
                          <Tag>{label()}</Tag>
                        </div>
                        <div class="flex items-center gap-1.5">
                          <Show when={current()?.status === "needs_auth"}>
                            <Button
                              type="button"
                              size="small"
                              variant="secondary"
                              disabled={state.authenticating === name}
                              onClick={() => void authenticate(name)}
                            >
                              {state.authenticating === name
                                ? language.t("common.loading")
                                : language.t("settings.knowledge.action.authenticate")}
                            </Button>
                          </Show>
                          <Switch
                            checked={entry.enabled !== false}
                            disabled={state.saving}
                            onChange={() => void toggle(name, entry)}
                            aria-label={language.t("settings.knowledge.action.toggle")}
                          />
                          <IconButton
                            icon="edit"
                            variant="ghost"
                            disabled={state.saving}
                            onClick={() => edit(name, entry)}
                            aria-label={language.t("common.edit")}
                          />
                          <IconButton
                            icon="trash"
                            variant="ghost"
                            disabled={state.saving}
                            onClick={() => void remove(name)}
                            aria-label={language.t("common.delete")}
                          />
                        </div>
                      </div>
                      <div class="flex flex-col gap-1 pl-7 min-w-0">
                        <span class="text-12-regular text-text-weak truncate">{entry.url}</span>
                        <span class="text-11-regular text-text-weaker">
                          {language.t("settings.knowledge.toolHint", { tool: `${name}_knowledge_search` })}
                        </span>
                        <Show when={error()}>
                          {(message) => <span class="text-11-regular text-text-weaker truncate">{message()}</span>}
                        </Show>
                      </div>
                    </div>
                  )
                }}
              </For>
            </Show>
          </SettingsList>
        </div>

        <div class="flex flex-col gap-1">
          <h3 class="text-14-medium text-text-strong pb-2">
            {state.form.editing
              ? language.t("settings.knowledge.section.edit")
              : language.t("settings.knowledge.section.add")}
          </h3>
          <SettingsList>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
              <TextField
                label={language.t("settings.knowledge.field.name")}
                placeholder={language.t("settings.knowledge.field.namePlaceholder")}
                value={state.form.name}
                onChange={(value) => setState("form", "name", value)}
              />
              <TextField
                label={language.t("settings.knowledge.field.url")}
                placeholder={language.t("settings.knowledge.field.urlPlaceholder")}
                value={state.form.url}
                onChange={(value) => setState("form", "url", value)}
              />
              <TextField
                label={language.t("settings.knowledge.field.timeout")}
                placeholder={language.t("settings.knowledge.field.timeoutPlaceholder")}
                value={state.form.timeout}
                onChange={(value) => setState("form", "timeout", value)}
              />
              <div class="flex items-end pb-2">
                <Switch checked={state.form.oauth} onChange={(value) => setState("form", "oauth", value)}>
                  {language.t("settings.knowledge.field.oauth")}
                </Switch>
              </div>
              <div class="sm:col-span-2">
                <TextField
                  multiline
                  label={language.t("settings.knowledge.field.headers")}
                  placeholder={language.t("settings.knowledge.field.headersPlaceholder")}
                  description={language.t("settings.knowledge.field.headersDescription")}
                  value={state.form.headers}
                  onChange={(value) => setState("form", "headers", value)}
                />
              </div>
              <div class="flex flex-wrap gap-2 sm:col-span-2">
                <Button type="button" size="large" variant="primary" disabled={state.saving} onClick={() => void save()}>
                  {state.saving ? language.t("common.saving") : language.t("common.save")}
                </Button>
                <Show when={state.form.editing}>
                  <Button type="button" size="large" variant="ghost" onClick={() => setState("form", { ...emptyForm })}>
                    {language.t("common.cancel")}
                  </Button>
                </Show>
              </div>
            </div>
          </SettingsList>
        </div>
      </div>
    </div>
  )
}
