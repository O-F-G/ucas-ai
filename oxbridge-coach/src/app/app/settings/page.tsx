"use client"

import { useRef } from "react"
import { toast } from "sonner"
import { Check, ChevronRight } from "lucide-react"
import { PageHeader } from "@/components/require-profile"
import { SettingsGroup } from "@/components/settings-group"
import { Switch } from "@/components/ui/switch"
import { useLang } from "@/lib/i18n"
import { exportAll, importAll, resetAll, stores, useHydrated, useStore } from "@/lib/storage"
import type { Settings } from "@/lib/types"
import { PROVIDER_LABELS, useAiStatus } from "@/lib/use-ai-status"
import { cn } from "@/lib/utils"

const CHOICES: Settings["provider"][] = ["auto", "claude", "qwen", "deepseek", "demo"]

export default function SettingsPage() {
  const { t, lang, pick } = useLang()
  const hydrated = useHydrated()
  const [settings, setSettings] = useStore(stores.settings)
  const { status, effective } = useAiStatus()
  const fileRef = useRef<HTMLInputElement>(null)

  if (!hydrated) return null

  const keyState = (p: Settings["provider"]) => (!status || p === "auto" || p === "demo" ? null : status.providers[p])

  const subtitle = (p: Settings["provider"]) => {
    if (p === "auto") return status ? `→ ${PROVIDER_LABELS[status.auto][lang]}` : undefined
    if (p === "qwen" || p === "deepseek") return pick("Works in mainland China", "中国大陆可直接使用")
    if (p === "claude") return pick("May need a proxy in mainland China", "中国大陆可能需要代理")
    return pick("Built-in rules, no API key needed", "内置规则，无需 API 密钥")
  }

  const download = () => {
    const blob = new Blob([exportAll()], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `oxbridge-coach-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const upload = async (file: File) => {
    try {
      importAll(await file.text())
      toast.success(t("imported"))
    } catch {
      toast.error(t("importFailed"))
    }
  }

  const fallbackWarning =
    status && settings.provider !== "auto" && settings.provider !== "demo" && !status.providers[settings.provider]
      ? pick(
          `No key for ${PROVIDER_LABELS[settings.provider].en} on the server, so replies will use ${PROVIDER_LABELS[effective].en}.`,
          `服务器上没有 ${PROVIDER_LABELS[settings.provider].zh} 的密钥，将改用 ${PROVIDER_LABELS[effective].zh}。`
        )
      : undefined

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("settingsTitle")} />

      <div className="space-y-8">
        <SettingsGroup title={t("aiProvider")} footer={fallbackWarning ?? t("aiProviderIntro")}>
          <div role="radiogroup" aria-label={t("aiProvider")} className="divide-y divide-border">
            {CHOICES.map((p) => {
              const configured = keyState(p)
              const selected = settings.provider === p
              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSettings((s) => ({ ...s, provider: p }))}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-200 hover:bg-fill/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9375rem] tracking-[-0.01em]">{PROVIDER_LABELS[p][lang]}</span>
                    <span className="block text-xs text-muted-foreground">{subtitle(p)}</span>
                  </span>
                  {configured !== null && (
                    <span className={cn("flex items-center gap-1.5 text-xs", configured ? "text-success" : "text-muted-foreground")}>
                      <span className={cn("size-1.5 rounded-full", configured ? "bg-success" : "bg-foreground/20")} />
                      {configured ? t("configured") : t("notConfigured")}
                    </span>
                  )}
                  <Check className={cn("size-4 text-primary transition-opacity", selected ? "opacity-100" : "opacity-0")} strokeWidth={2.5} />
                </button>
              )
            })}
          </div>
        </SettingsGroup>

        <SettingsGroup footer={t("useJevHint")}>
          <div className="flex items-center gap-3 px-4 py-3">
            <label htmlFor="jev" className="min-w-0 flex-1 cursor-pointer">
              <span className="block text-[0.9375rem] tracking-[-0.01em]">{t("useJev")}</span>
              {status && (
                <span className={cn("block text-xs", status.jev ? "text-success" : "text-muted-foreground")}>
                  {status.jev ? t("configured") : t("notConfigured")}
                </span>
              )}
            </label>
            <Switch id="jev" checked={settings.useJev} onCheckedChange={(v) => setSettings((s) => ({ ...s, useJev: v }))} />
          </div>
        </SettingsGroup>

        <SettingsGroup title={t("data")} footer={t("dataIntro")}>
          <RowButton onClick={download}>{t("exportData")}</RowButton>
          <RowButton onClick={() => fileRef.current?.click()}>{t("importData")}</RowButton>
          <RowButton
            destructive
            onClick={() => {
              if (window.confirm(t("resetConfirm"))) resetAll()
            }}
          >
            {t("resetData")}
          </RowButton>
        </SettingsGroup>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) upload(f)
            e.target.value = ""
          }}
        />
      </div>
    </div>
  )
}

function RowButton({ children, onClick, destructive }: { children: React.ReactNode; onClick: () => void; destructive?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between px-4 py-3 text-left text-[0.9375rem] tracking-[-0.01em] transition-colors duration-200 hover:bg-fill/60",
        destructive ? "text-destructive" : "text-primary"
      )}
    >
      {children}
      {!destructive && <ChevronRight className="size-4 text-muted-foreground/60" />}
    </button>
  )
}
