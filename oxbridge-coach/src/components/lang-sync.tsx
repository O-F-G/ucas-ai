"use client"

import { useEffect } from "react"
import { useLang } from "@/lib/i18n"

/** Keeps <html lang> in step with the chosen interface language. */
export function LangSync() {
  const { lang } = useLang()
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en"
  }, [lang])
  return null
}
