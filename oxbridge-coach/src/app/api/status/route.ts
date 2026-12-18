import { providerStatus, resolveProvider } from "@/lib/ai/providers"
import { jevConfigured } from "@/lib/ai/jev"
import { connection } from "next/server"

export async function GET() {
  await connection()
  return Response.json({
    providers: providerStatus(),
    jev: jevConfigured(),
    auto: resolveProvider("auto"),
  })
}
