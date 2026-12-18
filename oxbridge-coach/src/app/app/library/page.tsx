"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { BookOpenCheck, MessagesSquare, Play, Plus, Trash2 } from "lucide-react"
import { ResourceCard, TYPE_LABELS } from "@/components/discovery/resource-card"
import { PageHeader, RequireProfile } from "@/components/require-profile"
import { Segmented } from "@/components/settings-group"
import { SimpleSelect } from "@/components/simple-select"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { coachHref, startSession } from "@/lib/coach/sessions"
import { CATALOG_MAP, type Resource } from "@/lib/discovery/catalog"
import { recommend } from "@/lib/discovery/recommend"
import { libraryTitle, useLibrary } from "@/lib/discovery/use-library"
import { useLang } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import type { LibraryItem, Profile, ResourceType, StatementQuestionId } from "@/lib/types"

export default function LibraryPage() {
  return <RequireProfile>{(profile) => <Library profile={profile} />}</RequireProfile>
}

type Filter = "all" | "book" | "watch" | "problems" | "competition"
const FILTER_TYPES: Record<Filter, Resource["type"][] | undefined> = {
  all: undefined,
  book: ["book"],
  watch: ["watch", "course"],
  problems: ["problems"],
  competition: ["competition"],
}

function Library({ profile }: { profile: Profile }) {
  const { pick } = useLang()
  const [view, setView] = useState<"for-you" | "mine">("for-you")
  const { library } = useLibrary()

  return (
    <div>
      <PageHeader
        eyebrow={pick("Library", "书库")}
        title={pick("Read less, think more.", "少读一点，多想一点。")}
        intro={pick(
          "A hand-picked library, ranked for you. Every item comes with a question to read with, because tutors care what you think about a book, not that you finished it.",
          "精选书库，为你排序。每项资源都附带一个阅读问题，因为导师在乎你对一本书的看法，而不是你读完了它。"
        )}
      >
        <Segmented
          ariaLabel={pick("View", "视图")}
          value={view}
          onChange={setView}
          options={[
            { value: "for-you", label: pick("For you", "为你推荐") },
            { value: "mine", label: `${pick("My list", "我的书单")}${library.length ? ` · ${library.length}` : ""}` },
          ]}
          className="w-64"
        />
      </PageHeader>
      {view === "for-you" ? <ForYou profile={profile} /> : <MyList />}
    </div>
  )
}

function ForYou({ profile }: { profile: Profile }) {
  const { pick } = useLang()
  const [model] = useStore(stores.model)
  const [library] = useStore(stores.library)
  const [filter, setFilter] = useState<Filter>("all")
  const recs = recommend(model, library, profile, { types: FILTER_TYPES[filter], limit: 12 })
  const noSignal = Object.keys(model.sparks).length === 0 && model.threads.length === 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "book", "watch", "problems", "competition"] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`press h-8 rounded-full px-3.5 text-[0.8125rem] font-medium ${filter === f ? "bg-foreground text-background" : "bg-fill text-foreground/80 hover:bg-fill/70"}`}
          >
            {f === "all" ? pick("All", "全部") : f === "watch" ? pick("Courses & video", "课程与视频") : pick(...TYPE_LABELS[f as ResourceType])}
          </button>
        ))}
      </div>
      {noSignal && (
        <p className="rounded-2xl bg-accent/60 px-4 py-3 text-sm text-accent-foreground">
          {pick("These are general picks for your subject. React to a few sparks on Discover and this list becomes yours.", "以下是本专业的通用推荐。在“发现”页回应几个问题，这份清单就会为你量身定制。")}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {recs.map((r) => (
          <ResourceCard key={r.resource.id} resource={r.resource} reason={noSignal ? undefined : r.reason} />
        ))}
      </div>
      {recs.length === 0 && <p className="text-sm text-muted-foreground">{pick("Nothing left in this category. Try another filter.", "这一类没有更多内容了，试试其他筛选。")}</p>}
    </div>
  )
}

function MyList() {
  const { pick, lang } = useLang()
  const router = useRouter()
  const { library, setStatus, remove, addCustom } = useLibrary()
  const [finishing, setFinishing] = useState<LibraryItem | null>(null)
  const [adding, setAdding] = useState(false)
  const groups: { status: LibraryItem["status"]; en: string; zh: string }[] = [
    { status: "reading", en: "Reading", zh: "在读" },
    { status: "saved", en: "Saved", zh: "已收藏" },
    { status: "finished", en: "Finished", zh: "已读完" },
  ]

  return (
    <div className="space-y-8">
      <div className="flex justify-end">
        <Button variant="secondary" onClick={() => setAdding(true)}>
          <Plus /> {pick("Add your own", "添加其他资源")}
        </Button>
      </div>
      {library.length === 0 && (
        <p className="glass-panel rounded-3xl p-8 text-center text-sm text-muted-foreground">
          {pick("Your list is empty. Save something from “For you” to start.", "你的书单还是空的。从“为你推荐”中收藏一项开始吧。")}
        </p>
      )}
      {groups.map((g) => {
        const items = library.filter((l) => l.status === g.status)
        if (!items.length) return null
        return (
          <section key={g.status}>
            <h2 className="mb-2 px-1 text-[0.8125rem] font-semibold text-muted-foreground">
              {pick(g.en, g.zh)} · {items.length}
            </h2>
            <ul className="glass-panel divide-y divide-border overflow-hidden rounded-2xl">
              {items.map((item) => {
                const meta = libraryTitle(item)
                const res = CATALOG_MAP.get(item.id)
                return (
                  <li key={item.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium tracking-[-0.01em]">{meta.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {meta.author}
                        {meta.author && " · "}
                        {pick(...TYPE_LABELS[meta.type])}
                      </p>
                      {res && item.status !== "finished" && <p className="mt-1 text-xs text-foreground/70">{pick(res.askEn, res.askZh)}</p>}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      {item.status === "saved" && (
                        <Button size="sm" variant="secondary" onClick={() => setStatus(item.id, "reading")}>
                          <Play /> {pick("Start", "开始")}
                        </Button>
                      )}
                      {item.status === "reading" && (
                        <Button size="sm" onClick={() => setFinishing(item)}>
                          <BookOpenCheck /> {pick("Finished", "读完了")}
                        </Button>
                      )}
                      {meta.type === "book" && (
                        <Button size="sm" variant="ghost" onClick={() => router.push(coachHref(startSession("book", lang, res ? item.id : undefined)))}>
                          <MessagesSquare /> {pick("Discuss", "讨论")}
                        </Button>
                      )}
                      <Button size="icon-sm" variant="ghost" aria-label={pick("Remove", "移除")} onClick={() => remove(item.id)}>
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      <FinishDialog item={finishing} onClose={() => setFinishing(null)} />
      <AddDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdd={(title, author, type) => {
          addCustom(title, author, type)
          setAdding(false)
        }}
      />
    </div>
  )
}

function FinishDialog({ item, onClose }: { item: LibraryItem | null; onClose: () => void }) {
  const { pick } = useLang()
  const { finish } = useLibrary()
  const [critique, setCritique] = useState("")
  const [question, setQuestion] = useState<StatementQuestionId>(1)
  const meta = item ? libraryTitle(item) : null
  const res = item ? CATALOG_MAP.get(item.id) : undefined

  return (
    <Dialog open={Boolean(item)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{pick("What did you think?", "你怎么看？")}</DialogTitle>
          <DialogDescription>
            {meta?.title}. {pick("Not a summary: where did it persuade you, and where didn't it?", "不要概述：它哪里说服了你，哪里没有？")}
          </DialogDescription>
        </DialogHeader>
        {res && <p className="rounded-2xl bg-fill px-3.5 py-2.5 text-[0.8125rem]">{pick(res.askEn, res.askZh)}</p>}
        <Textarea
          lang="en"
          value={critique}
          onChange={(e) => setCritique(e.target.value)}
          placeholder={pick("I was persuaded that…, but I think it underplays…", "I was persuaded that…, but I think it underplays…")}
          className="min-h-32"
        />
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{pick("Use in statement question", "用于文书问题")}</span>
          <SimpleSelect<StatementQuestionId>
            value={question}
            onChange={setQuestion}
            options={[1, 2, 3].map((q) => ({ value: q as StatementQuestionId, label: `Q${q}` }))}
            className="w-24"
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {pick("Cancel", "取消")}
          </Button>
          <Button
            onClick={() => {
              if (!item) return
              finish(item.id, critique, question)
              toast.success(critique.trim() ? pick("Finished, and saved to your evidence bank", "已读完，并已存入素材库") : pick("Marked as finished", "已标记为读完"))
              setCritique("")
              onClose()
            }}
          >
            {pick("Save", "保存")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddDialog({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (title: string, author: string, type: ResourceType) => void }) {
  const { pick } = useLang()
  const [title, setTitle] = useState("")
  const [author, setAuthor] = useState("")
  const [type, setType] = useState<ResourceType>("book")
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{pick("Add something you're reading or doing", "添加你正在读或做的内容")}</DialogTitle>
        </DialogHeader>
        <Input lang="en" placeholder={pick("Title", "标题")} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input lang="en" placeholder={pick("Author or source", "作者或来源")} value={author} onChange={(e) => setAuthor(e.target.value)} />
        <SimpleSelect<ResourceType>
          value={type}
          onChange={setType}
          options={(Object.keys(TYPE_LABELS) as ResourceType[]).map((t) => ({ value: t, label: pick(...TYPE_LABELS[t]) }))}
        />
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {pick("Cancel", "取消")}
          </Button>
          <Button
            disabled={!title.trim()}
            onClick={() => {
              onAdd(title.trim(), author.trim(), type)
              setTitle("")
              setAuthor("")
            }}
          >
            {pick("Add", "添加")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
