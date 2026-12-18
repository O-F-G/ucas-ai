"use client"

import { useSyncExternalStore } from "react"
import { EMPTY_MODEL } from "./coach/memory"
import type { ChatMessage, CoachSession, EvidenceItem, Feedback, LibraryItem, Profile, Settings, StatementAnswers, StudentModel } from "./types"

type Updater<T> = T | ((prev: T) => T)

export interface Store<T> {
  key: string
  get: () => T
  getServer: () => T
  set: (next: Updater<T>) => void
  subscribe: (cb: () => void) => () => void
  reset: () => void
}

const PREFIX = "oxbridge-coach:v1:"

/** `clientDefault` replaces `initial` in the browser when nothing has been saved yet. */
function createStore<T>(name: string, initial: T, clientDefault?: () => T): Store<T> {
  const key = PREFIX + name
  const listeners = new Set<() => void>()
  let cachedRaw: string | null | undefined
  let cachedValue: T = initial

  const get = (): T => {
    if (typeof window === "undefined") return initial
    let raw: string | null = null
    try {
      raw = window.localStorage.getItem(key)
    } catch {
      return cachedValue
    }
    if (raw === cachedRaw) return cachedValue
    cachedRaw = raw
    if (raw === null) {
      cachedValue = clientDefault ? clientDefault() : initial
    } else {
      try {
        cachedValue = JSON.parse(raw) as T
      } catch {
        cachedValue = initial
      }
    }
    return cachedValue
  }

  const emit = () => listeners.forEach((l) => l())

  const set = (next: Updater<T>) => {
    const prev = get()
    const value = typeof next === "function" ? (next as (p: T) => T)(prev) : next
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      cachedRaw = undefined
      cachedValue = value
    }
    emit()
  }

  const subscribe = (cb: () => void) => {
    listeners.add(cb)
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) cb()
    }
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(cb)
      window.removeEventListener("storage", onStorage)
    }
  }

  const reset = () => {
    try {
      window.localStorage.removeItem(key)
    } catch {}
    emit()
  }

  return { key, get, getServer: () => initial, set, subscribe, reset }
}

export const EMPTY_STATEMENT: StatementAnswers = { 1: "", 2: "", 3: "" }

const DEFAULT_SETTINGS: Settings = { lang: "en", provider: "auto", useJev: false }

export const stores = {
  profile: createStore<Profile | null>("profile", null),
  settings: createStore<Settings>("settings", DEFAULT_SETTINGS, () => ({
    ...DEFAULT_SETTINGS,
    lang: navigator.language?.toLowerCase().startsWith("zh") ? "zh" : "en",
  })),
  evidence: createStore<EvidenceItem[]>("evidence", []),
  statement: createStore<StatementAnswers>("statement", EMPTY_STATEMENT),
  checklist: createStore<Record<string, Record<string, boolean>>>("checklist", {}),
  feedback: createStore<Feedback | null>("feedback", null),
  model: createStore<StudentModel>("model", EMPTY_MODEL),
  library: createStore<LibraryItem[]>("library", []),
  sessions: createStore<CoachSession[]>("sessions", [], migrateLegacyChat),
}

/** v0 kept one flat chat; carry it over as an "Ask anything" session. */
function migrateLegacyChat(): CoachSession[] {
  try {
    const msgs = JSON.parse(window.localStorage.getItem(PREFIX + "chat") ?? "[]") as ChatMessage[]
    if (!Array.isArray(msgs) || !msgs.length) return []
    return [{ id: "legacy", mode: "open", title: "Earlier conversation", messages: msgs, createdAt: msgs[0].createdAt, updatedAt: msgs.at(-1)!.createdAt }]
  } catch {
    return []
  }
}

export function useStore<T>(store: Store<T>): [T, (next: Updater<T>) => void] {
  const value = useSyncExternalStore(store.subscribe, store.get, store.getServer)
  return [value, store.set]
}

const noopSubscribe = () => () => {}

/** False during SSR and hydration, true once running in the browser with localStorage available. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  )
}

export function exportAll(): string {
  const data: Record<string, unknown> = {}
  for (const [name, store] of Object.entries(stores)) data[name] = store.get()
  return JSON.stringify({ app: "oxbridge-coach", version: 1, exportedAt: new Date().toISOString(), data }, null, 2)
}

export function importAll(json: string) {
  const parsed = JSON.parse(json) as { app?: string; data?: Record<string, unknown> }
  if (parsed.app !== "oxbridge-coach" || !parsed.data) throw new Error("Not an Oxbridge Coach export file")
  for (const [name, store] of Object.entries(stores)) {
    if (name in parsed.data) (store as Store<unknown>).set(parsed.data[name])
  }
}

export function resetAll() {
  for (const store of Object.values(stores)) store.reset()
}
