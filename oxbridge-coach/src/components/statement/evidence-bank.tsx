"use client"

import { useState } from "react"
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react"
import { SimpleSelect } from "@/components/simple-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useLang, type DictKey } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"
import type { EvidenceItem, EvidenceType, StatementQuestionId } from "@/lib/types"
import { uid } from "@/lib/utils"

const TYPES: EvidenceType[] = ["book", "article", "lecture", "project", "competition", "experience", "other"]
const QUESTIONS: StatementQuestionId[] = [1, 2, 3]
const MAX_BOOKS_HINT = 4
const THIN_CRITIQUE = 40

type Draft = Omit<EvidenceItem, "id" | "createdAt">
const EMPTY: Draft = { type: "book", title: "", author: "", critique: "", question: 1 }

export function EvidenceBank() {
  const { t } = useLang()
  const [evidence, setEvidence] = useStore(stores.evidence)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [editingId, setEditingId] = useState<string | null>(null)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))

  const books = evidence.filter((e) => e.type === "book").length
  const typeLabel = (type: EvidenceType) => t(`evidenceTypes_${type}` as DictKey)

  const submit = () => {
    if (!draft.title.trim()) return
    if (editingId) {
      setEvidence((list) => list.map((e) => (e.id === editingId ? { ...e, ...draft } : e)))
    } else {
      setEvidence((list) => [...list, { ...draft, id: uid(), createdAt: Date.now() }])
    }
    setDraft(EMPTY)
    setEditingId(null)
  }

  const startEdit = (e: EvidenceItem) => {
    setEditingId(e.id)
    setDraft({ type: e.type, title: e.title, author: e.author, critique: e.critique, question: e.question })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <Card className="h-fit lg:sticky lg:top-12">
        <CardHeader>
          <CardTitle>{editingId ? t("edit") : t("addEvidence")}</CardTitle>
          <CardDescription>{t("evidenceIntro")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="ev-type">{t("evidenceType")}</Label>
              <SimpleSelect<EvidenceType>
                id="ev-type"
                value={draft.type}
                onChange={(v) => set("type", v)}
                options={TYPES.map((type) => ({ value: type, label: typeLabel(type) }))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ev-q">{t("evidenceQuestion")}</Label>
              <SimpleSelect<StatementQuestionId>
                id="ev-q"
                value={draft.question}
                onChange={(v) => set("question", v)}
                options={QUESTIONS.map((q) => ({ value: q, label: `Q${q}` }))}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ev-title">{t("evidenceTitle")}</Label>
            <Input id="ev-title" lang="en" value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={200} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ev-author">{t("evidenceAuthor")}</Label>
            <Input id="ev-author" lang="en" value={draft.author} onChange={(e) => set("author", e.target.value)} maxLength={120} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="ev-critique">{t("evidenceCritique")}</Label>
            <Textarea
              id="ev-critique"
              value={draft.critique}
              onChange={(e) => set("critique", e.target.value)}
              placeholder={t("evidenceCritiqueHint")}
              className="min-h-28"
              maxLength={1500}
            />
          </div>
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button
                variant="ghost"
                onClick={() => {
                  setEditingId(null)
                  setDraft(EMPTY)
                }}
              >
                {t("cancel")}
              </Button>
            )}
            <Button onClick={submit} disabled={!draft.title.trim()}>
              {editingId ? t("saveEdit") : (
                <>
                  <Plus /> {t("add")}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {books > MAX_BOOKS_HINT && (
          <p className="flex gap-2 rounded-2xl bg-warning/10 p-3.5 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
            {t("tooManyBooks")}
          </p>
        )}
        {evidence.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">{t("noEvidence")}</CardContent>
          </Card>
        )}
        {QUESTIONS.map((q) => {
          const items = evidence.filter((e) => e.question === q)
          if (!items.length) return null
          return (
            <section key={q} className="space-y-2">
              <h3 className="text-sm font-semibold">
                Q{q}. <span className="font-normal text-muted-foreground">{t(`q${q}` as DictKey)}</span>
              </h3>
              {items.map((e) => (
                <Card key={e.id} size="sm">
                  <CardContent className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{typeLabel(e.type)}</Badge>
                          <span className="font-medium">{e.title}</span>
                        </div>
                        {e.author && <p className="text-xs text-muted-foreground">{e.author}</p>}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => startEdit(e)} aria-label={t("edit")}>
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setEvidence((list) => list.filter((x) => x.id !== e.id))}
                          aria-label={t("delete")}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>
                    {e.critique && <p className="text-sm whitespace-pre-wrap">{e.critique}</p>}
                    {e.critique.trim().length < THIN_CRITIQUE && (
                      <p className="flex items-center gap-1.5 text-xs text-warning">
                        <AlertTriangle className="size-3.5" /> {t("thinCritique")}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
