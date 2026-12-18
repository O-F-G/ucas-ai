"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="text-display">Something went wrong.</h1>
      <p className="mt-3 text-lg text-muted-foreground">出错了。你的数据仍安全地保存在浏览器中。</p>
      <p className="mt-1 text-sm text-muted-foreground">Your data is still saved in your browser.</p>
      <Button size="lg" className="mt-8" onClick={reset}>
        Try again · 重试
      </Button>
    </main>
  )
}
