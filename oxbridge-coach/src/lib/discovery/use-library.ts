"use client"

import { stores, useStore } from "../storage"
import type { EvidenceType, LibraryItem, LibraryStatus, ResourceType, StatementQuestionId } from "../types"
import { uid } from "../utils"
import { CATALOG_MAP } from "./catalog"

const EVIDENCE_TYPE: Record<ResourceType, EvidenceType> = {
  book: "book",
  course: "lecture",
  watch: "lecture",
  problems: "project",
  competition: "competition",
  website: "article",
}

export function libraryTitle(item: LibraryItem) {
  const r = CATALOG_MAP.get(item.id)
  return r ? { title: r.title, author: r.author, type: r.type } : item.custom ?? { title: item.id, author: "", type: "book" as ResourceType }
}

export function useLibrary() {
  const [library, setLibrary] = useStore(stores.library)

  const status = (id: string) => library.find((l) => l.id === id)?.status

  const add = (id: string, s: LibraryStatus = "saved", threadId?: string) =>
    setLibrary((list) => (list.some((l) => l.id === id) ? list.map((l) => (l.id === id ? { ...l, status: s } : l)) : [{ id, status: s, threadId, addedAt: Date.now() }, ...list]))

  const addCustom = (title: string, author: string, type: ResourceType) =>
    setLibrary((list) => [{ id: `custom:${uid()}`, status: "reading", custom: { title, author, type }, addedAt: Date.now() }, ...list])

  const setStatus = (id: string, s: LibraryStatus) =>
    setLibrary((list) => list.map((l) => (l.id === id ? { ...l, status: s, finishedAt: s === "finished" ? Date.now() : l.finishedAt } : l)))

  const remove = (id: string) => setLibrary((list) => list.filter((l) => l.id !== id))

  /** Finishing turns the student's own response into evidence for the statement. */
  const finish = (id: string, critique: string, question: StatementQuestionId) => {
    const item = library.find((l) => l.id === id)
    if (!item) return
    const meta = libraryTitle(item)
    setStatus(id, "finished")
    if (critique.trim()) {
      stores.evidence.set((list) => [
        ...list,
        { id: uid(), type: EVIDENCE_TYPE[meta.type], title: meta.title, author: meta.author, critique: critique.trim(), question, createdAt: Date.now() },
      ])
    }
  }

  return { library, status, add, addCustom, setStatus, remove, finish }
}
