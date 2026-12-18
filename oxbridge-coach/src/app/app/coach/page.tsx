"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { ArrowUp, BookOpen, CalendarCheck, Loader2, MessageCircle, Mic, Sparkles, Trash2, Undo2 } from "lucide-react"
import { CoachNotes } from "@/components/coach/coach-notes"
import { ResourceCard } from "@/components/discovery/resource-card"
import { RequireProfile } from "@/components/require-profile"
import { SimpleMarkdown } from "@/components/simple-markdown"
import { SimpleSelect } from "@/components/simple-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { applyMemory, undoMemory } from "@/lib/coach/memory"
import { MODE_MAP, MODES } from "@/lib/coach/modes"
import { coachHref, startSession } from "@/lib/coach/sessions"
import { CATALOG_MAP } from "@/lib/discovery/catalog"
import { formatDate } from "@/lib/format"
import { useLang } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import type { ChatMessage, CoachMode, CoachSession, MemoryUpdate, Profile } from "@/lib/types"
import { PROVIDER_LABELS, useAiStatus } from "@/lib/use-ai-status"
import { cn, uid } from "@/lib/utils"

const MODE_ICONS: Record<CoachMode, typeof Sparkles> = {
  discover: Sparkles,
  book: BookOpen,
  checkin: CalendarCheck,
  interview: Mic,
  open: MessageCircle,
}

export default function CoachPage() {
  return (
    <RequireProfile>
      {(profile) => (
        <Suspense fallback={null}>
          <Coach profile={profile} />
        </Suspense>
      )}
    </RequireProfile>
  )
}

function makeMessage(role: ChatMessage["role"], content: string, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id: uid(), role, content, createdAt: Date.now(), ...extra }
}

function updateSession(id: string, fn: (s: CoachSession) => CoachSession) {
  stores.sessions.set((list) => list.map((s) => (s.id === id ? fn(s) : s)))
}

function Coach({ profile }: { profile: Profile }) {
  const { pick, lang } = useLang()
  const router = useRouter()
  const params = useSearchParams()
  const [sessions, setSessions] = useStore(stores.sessions)
  const [settings] = useStore(stores.settings)
  const { effective, isDemo, status } = useAiStatus()
  const [pending, setPending] = useState<string | null>(null)
  const requested = useRef(new Set<string>())

  const active = sessions.find((s) => s.id === params.get("s")) ?? (params.get("s") ? undefined : sessions[0])

  const request = useCallback(
    async (session: CoachSession, messages: ChatMessage[]) => {
      setPending(session.id)
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            profile,
            lang,
            provider: settings.provider,
            mode: session.mode,
            focus: session.focus,
            sessionId: session.id,
            messages: messages.map(({ role, content }) => ({ role, content })),
            model: stores.model.get(),
            library: stores.library.get(),
            evidence: stores.evidence.get(),
            statement: stores.statement.get(),
          }),
        })
        if (res.status === 429) {
          toast.warning(pick("You're going a bit fast. Please wait a few minutes and try again.", "请求有点频繁，请几分钟后再试。"))
          return
        }
        if (!res.ok) throw new Error(String(res.status))
        const data = (await res.json()) as { reply: string; memory?: MemoryUpdate; provider: string; note?: string }
        if (data.note === "provider-failed") toast.warning(pick("The AI provider didn't respond, so your coach is using built-in rules.", "AI 服务没有响应，教练暂用内置规则。"))
        let notedIds: string[] = []
        const current = stores.model.get()
        if (data.memory) {
          const applied = applyMemory(current, data.memory)
          notedIds = applied.created
          stores.model.set(session.mode === "checkin" ? { ...applied.model, lastCheckIn: Date.now() } : applied.model)
        } else if (session.mode === "checkin") {
          stores.model.set({ ...current, lastCheckIn: Date.now() })
        }
        updateSession(session.id, (s) => ({
          ...s,
          messages: [...s.messages, makeMessage("assistant", data.reply, { demo: data.provider === "demo", noted: data.memory, notedIds })],
          updatedAt: Date.now(),
        }))
      } catch {
        toast.error(pick("Something went wrong. Try again.", "出错了，请重试。"))
      } finally {
        setPending(null)
      }
    },
    [profile, lang, settings.provider, pick]
  )

  // The tutor opens every new session.
  useEffect(() => {
    if (!active || active.messages.length || requested.current.has(active.id)) return
    requested.current.add(active.id)
    request(active, [])
  }, [active, request])

  const newSession = (mode: CoachMode) => router.replace(coachHref(startSession(mode, lang)))

  const send = (text: string) => {
    if (!active || !text.trim() || pending) return
    const msg = makeMessage("user", text.trim())
    const messages = [...active.messages, msg]
    updateSession(active.id, (s) => ({ ...s, messages, updatedAt: Date.now() }))
    request({ ...active, messages }, messages)
  }

  return (
    <div data-wide className="grid gap-6 lg:grid-cols-[15rem_1fr] xl:grid-cols-[15rem_1fr_17rem]">
      {/* Session rail */}
      <aside className="hidden space-y-6 lg:block">
        <div>
          <h2 className="mb-2 px-1 text-[0.8125rem] font-semibold text-muted-foreground">{pick("Start a session", "开始新会话")}</h2>
          <div className="glass-panel divide-y divide-border overflow-hidden rounded-2xl">
            {MODES.map((m) => {
              const Icon = MODE_ICONS[m.id]
              return (
                <button key={m.id} type="button" onClick={() => newSession(m.id)} className="flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-fill/60">
                  <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>
                    <span className="block text-sm font-medium tracking-[-0.01em]">{pick(m.en, m.zh)}</span>
                    <span className="block text-xs leading-snug text-muted-foreground">{pick(m.descEn, m.descZh)}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
        {sessions.length > 0 && (
          <div>
            <h2 className="mb-2 px-1 text-[0.8125rem] font-semibold text-muted-foreground">{pick("Recent", "最近")}</h2>
            <ul className="space-y-0.5">
              {sessions.slice(0, 12).map((s) => {
                const Icon = MODE_ICONS[s.mode]
                return (
                  <li key={s.id} className="group flex items-center">
                    <button
                      type="button"
                      onClick={() => router.replace(coachHref(s.id))}
                      className={cn(
                        "flex min-w-0 flex-1 items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-sm transition-colors",
                        active?.id === s.id ? "bg-primary text-primary-foreground" : "hover:bg-fill"
                      )}
                    >
                      <Icon className="size-3.5 shrink-0 opacity-80" />
                      <span className="truncate">{s.title}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={pick("Delete session", "删除会话")}
                      onClick={() => setSessions((list) => list.filter((x) => x.id !== s.id))}
                      className="ml-0.5 hidden size-7 items-center justify-center rounded-full text-muted-foreground group-hover:flex hover:bg-fill"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </aside>

      {/* Conversation */}
      <section className="flex h-[calc(100dvh-10rem)] min-w-0 flex-col lg:h-[calc(100dvh-6rem)]">
        <div className="mb-4 flex flex-wrap items-center gap-2 lg:hidden">
          <SimpleSelect<string>
            value={active?.id ?? ""}
            onChange={(id) => router.replace(coachHref(id))}
            options={[
              ...(active ? [] : [{ value: "", label: pick("Choose a session", "选择会话") }]),
              ...sessions.slice(0, 12).map((s) => ({ value: s.id, label: s.title })),
            ]}
            className="w-auto min-w-0 flex-1"
          />
          <SimpleSelect<string>
            value="new"
            onChange={(m) => m !== "new" && newSession(m as CoachMode)}
            options={[{ value: "new", label: pick("New…", "新建…") }, ...MODES.map((m) => ({ value: m.id, label: pick(m.en, m.zh) }))]}
            className="w-32"
          />
        </div>

        {!active ? (
          <ModePicker onPick={newSession} />
        ) : (
          <Conversation session={active} pending={pending === active.id} onSend={send} isDemo={isDemo && Boolean(status)} providerLabel={PROVIDER_LABELS[effective][lang]} />
        )}
      </section>

      {/* What the coach knows */}
      <aside className="hidden xl:block">
        <h2 className="mb-3 px-1 text-[0.8125rem] font-semibold text-muted-foreground">{pick("Your coach's notes", "教练笔记")}</h2>
        <div className="glass-panel max-h-[calc(100dvh-9rem)] overflow-y-auto rounded-3xl p-5">
          <CoachNotes sections={["commitments", "threads", "observations"]} />
        </div>
      </aside>
    </div>
  )
}

function ModePicker({ onPick }: { onPick: (m: CoachMode) => void }) {
  const { pick } = useLang()
  const [model] = useStore(stores.model)
  const open = model.commitments.filter((c) => c.status === "open").length
  const suggested: CoachMode = open ? "checkin" : Object.keys(model.sparks).length ? "discover" : "open"
  return (
    <div className="flex flex-1 flex-col justify-center">
      <p className="text-[0.8125rem] font-semibold text-primary">{pick("Your coach", "你的教练")}</p>
      <h1 className="text-display mt-1">{pick("What shall we work on?", "今天我们做什么？")}</h1>
      <p className="mt-3 max-w-xl text-[1.0625rem] text-muted-foreground">
        {pick(
          "Your coach remembers your threads, reading and commitments, and teaches by asking, not telling.",
          "你的教练记得你的探索主线、阅读和承诺，通过提问而不是灌输来教学。"
        )}
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {MODES.map((m) => {
          const Icon = MODE_ICONS[m.id]
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onPick(m.id)}
              className={cn("glass-panel lift flex items-start gap-4 rounded-3xl p-5 text-left", m.id === suggested && "ring-2 ring-primary/50")}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
                <Icon className="size-5" />
              </span>
              <span>
                <span className="flex items-center gap-2 font-semibold tracking-[-0.015em]">
                  {pick(m.en, m.zh)}
                  {m.id === suggested && <Badge>{pick("Suggested", "推荐")}</Badge>}
                </span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{pick(m.descEn, m.descZh)}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Conversation({
  session,
  pending,
  onSend,
  isDemo,
  providerLabel,
}: {
  session: CoachSession
  pending: boolean
  onSend: (text: string) => void
  isDemo: boolean
  providerLabel: string
}) {
  const { pick, lang } = useLang()
  const [input, setInput] = useState("")
  const endRef = useRef<HTMLDivElement>(null)
  const mode = MODE_MAP.get(session.mode)!
  const Icon = MODE_ICONS[session.mode]

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [session.messages.length, pending])

  const submit = () => {
    onSend(input)
    setInput("")
  }

  return (
    <div className="glass-panel flex min-h-0 flex-1 flex-col rounded-[28px]">
      <header className="flex items-center gap-3 border-b hairline px-5 py-3.5">
        <span className="flex size-8 items-center justify-center rounded-xl bg-accent text-primary">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold tracking-[-0.01em]">{session.title}</p>
          <p className="text-xs text-muted-foreground">
            {formatDate(new Date(session.createdAt), lang, { day: "numeric", month: "short" })} · {isDemo ? pick("Demo mode", "演示模式") : providerLabel}
          </p>
        </div>
        <Badge variant="secondary" className="hidden sm:inline-flex">
          {pick(mode.en, mode.zh)}
        </Badge>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {session.messages.map((m) => (
          <MessageView key={m.id} message={m} sessionId={session.id} />
        ))}
        {pending && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> {pick("Thinking…", "思考中…")}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="m-3 flex items-end gap-2 rounded-[22px] bg-fill p-1.5 pl-2 transition-shadow duration-300 focus-within:shadow-[0_0_0_4px_var(--ring)]"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
          placeholder={session.mode === "interview" ? pick("Answer in English, and think aloud…", "请用英文回答，边想边说…") : pick("Reply to your coach…", "回复你的教练…")}
          className="max-h-40 min-h-9 resize-none bg-transparent px-2 py-1.5 focus-visible:border-transparent focus-visible:bg-transparent focus-visible:ring-0"
          lang={session.mode === "interview" ? "en" : undefined}
          rows={1}
          maxLength={4000}
        />
        <Button type="submit" size="icon" disabled={!input.trim() || pending} aria-label={pick("Send", "发送")}>
          <ArrowUp strokeWidth={2.5} />
        </Button>
      </form>
    </div>
  )
}

function MessageView({ message: m, sessionId }: { message: ChatMessage; sessionId: string }) {
  const { pick } = useLang()
  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="animate-in fade-in-0 slide-in-from-bottom-1 max-w-[85%] rounded-[20px] rounded-br-md bg-primary px-4 py-2.5 text-[0.9375rem] leading-relaxed text-primary-foreground duration-300">
          <p className="whitespace-pre-wrap">{m.content}</p>
        </div>
      </div>
    )
  }
  const recs = (m.noted?.recommend ?? []).map((id) => CATALOG_MAP.get(id)).filter((r) => r !== undefined)
  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 space-y-2.5 duration-300">
      <div className="max-w-[88%] rounded-[20px] rounded-bl-md bg-fill px-4 py-3 text-[0.9375rem] leading-relaxed">
        <SimpleMarkdown text={m.content} />
        {m.demo && <p className="mt-1.5 text-[0.65rem] opacity-60">{pick("Demo mode", "演示模式")}</p>}
      </div>
      <NotedChips message={m} sessionId={sessionId} />
      {recs.length > 0 && (
        <div className="grid max-w-[88%] gap-3 sm:grid-cols-2">
          {recs.map((r) => (
            <ResourceCard key={r.id} resource={r} compact />
          ))}
        </div>
      )}
    </div>
  )
}

/** Shows what the coach wrote into the learner profile from this reply, with one-tap undo. */
function NotedChips({ message: m, sessionId }: { message: ChatMessage; sessionId: string }) {
  const { pick } = useLang()
  const n = m.noted
  if (!n || !m.notedIds?.length) return null
  const bits = [
    ...(n.threads ?? []).map((t) => pick(`Thread: ${t.title}`, `主线：${t.title}`)),
    ...(n.commitments ?? []).map((c) => pick(`Commitment: ${c.text}`, `承诺：${c.text}`)),
    ...(n.interests ?? []).map((i) => pick(`Interest: ${i.label}`, `兴趣：${i.label}`)),
    ...(n.observations ?? []).map((o) => pick(`Noticed: ${o.text}`, `观察：${o.text}`)),
  ]
  if (!bits.length) return null

  const undo = () => {
    stores.model.set((model) => undoMemory(model, m.notedIds ?? []))
    updateSession(sessionId, (s) => ({ ...s, messages: s.messages.map((x) => (x.id === m.id ? { ...x, undone: true } : x)) }))
  }

  return (
    <div className={cn("flex max-w-[88%] flex-wrap items-center gap-1.5", m.undone && "opacity-40")}>
      <span className="text-[0.7rem] font-medium text-muted-foreground">{m.undone ? pick("Removed", "已撤销") : pick("Coach noted", "教练记下")}</span>
      {bits.map((b) => (
        <span key={b} className={cn("max-w-full truncate rounded-full bg-accent px-2.5 py-0.5 text-[0.7rem] text-accent-foreground", m.undone && "line-through")}>
          {b}
        </span>
      ))}
      {!m.undone && (
        <button type="button" onClick={undo} className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[0.7rem] text-muted-foreground hover:bg-fill hover:text-foreground">
          <Undo2 className="size-3" /> {pick("Undo", "撤销")}
        </button>
      )}
    </div>
  )
}
