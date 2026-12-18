import { ImageResponse } from "next/og"
import { site } from "@/config/site"

export const alt = `${site.name}: plan, write and prepare your Oxford or Cambridge application`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background:
            "radial-gradient(1200px 700px at 0% 0%, #dbeaff, rgba(245,245,247,0) 60%), radial-gradient(900px 600px at 100% 0%, #efe3fb, rgba(245,245,247,0) 60%), #f5f5f7",
          color: "#1d1d1f",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(180deg, #2b8cff, #0062d6)",
            }}
          >
            <svg width="40" height="40" viewBox="0 0 64 64" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M52 27.5 32 18l-20 9.5L32 37z" />
              <path d="M21 32v9c0 3 5 6 11 6s11-3 11-6v-9" />
              <path d="M52 27.5V38" />
            </svg>
          </div>
          <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: -1 }}>{site.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3.5, lineHeight: 1.04 }}>Your Oxbridge application,</div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3.5, lineHeight: 1.04, color: "#0071e3" }}>thoughtfully planned.</div>
          <div style={{ marginTop: 28, fontSize: 30, color: "#6e6e73", letterSpacing: -0.5 }}>
            Roadmap · Statement planner · Critique, never ghostwriting · AI coach
          </div>
        </div>
      </div>
    ),
    size
  )
}
