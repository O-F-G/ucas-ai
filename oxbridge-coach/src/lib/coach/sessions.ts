"use client"

import { CATALOG_MAP } from "../discovery/catalog"
import { stores } from "../storage"
import type { CoachMode, CoachSession, Lang } from "../types"
import { uid } from "../utils"
import { MODE_MAP } from "./modes"

export function sessionTitle(mode: CoachMode, lang: Lang, focus?: string): string {
  const def = MODE_MAP.get(mode)!
  const base = lang === "zh" ? def.zh : def.en
  const res = focus ? CATALOG_MAP.get(focus) : undefined
  const thread = focus ? stores.model.get().threads.find((t) => t.id === focus) : undefined
  const extra = res?.title ?? thread?.title
  return extra ? `${base}: ${extra}` : base
}

/** Create a session and return its id; the coach page opens it and asks the tutor to speak first. */
export function startSession(mode: CoachMode, lang: Lang, focus?: string): string {
  const now = Date.now()
  const session: CoachSession = { id: uid(), mode, title: sessionTitle(mode, lang, focus), focus, messages: [], createdAt: now, updatedAt: now }
  stores.sessions.set((list) => [session, ...list].slice(0, 50))
  return session.id
}

export function coachHref(id: string) {
  return `/app/coach?s=${encodeURIComponent(id)}`
}
