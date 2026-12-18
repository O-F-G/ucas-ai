import { ImageResponse } from "next/og"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #2b8cff, #0062d6)",
        }}
      >
        <svg width="112" height="112" viewBox="0 0 64 64" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M52 27.5 32 18l-20 9.5L32 37z" />
          <path d="M21 32v9c0 3 5 6 11 6s11-3 11-6v-9" />
          <path d="M52 27.5V38" />
        </svg>
      </div>
    ),
    size
  )
}
