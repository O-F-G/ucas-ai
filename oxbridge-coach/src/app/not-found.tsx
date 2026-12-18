import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-[0.9375rem] font-semibold text-primary">404</p>
      <h1 className="text-display mt-2">This page doesn’t exist.</h1>
      <p className="mt-3 text-lg text-muted-foreground">页面不存在。</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className={buttonVariants({ size: "lg", variant: "secondary" })}>
          Home · 首页
        </Link>
        <Link href="/app" className={buttonVariants({ size: "lg" })}>
          Open app · 打开应用
        </Link>
      </div>
    </main>
  )
}
