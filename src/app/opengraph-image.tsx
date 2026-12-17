import { ImageResponse } from "next/og";

export const alt = "NECTAR — Every sip, a new experience";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const colors = ["#294D32", "#C88A42", "#B72C50", "#F47C35", "#563A86", "#48261D"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "#526B48", color: "#F5F0E3" }}>
        <svg width="90" height="112" viewBox="0 0 64 80"><path fill="#E9B949" fillRule="evenodd" d="M32 2C32 2 6 33 6 52.5C6 67.1 17.6 78 32 78C46.4 78 58 67.1 58 52.5C58 33 32 2 32 2ZM23.5 43C18.2 49.6 17.4 59.3 22.6 66.4C24 68.3 25.7 69.8 27.6 71C21.4 63.8 21.1 52.7 26.8 44.6C29.5 40.7 33.4 37.8 37.6 36.2C32.4 36.4 27 38.6 23.5 43Z" /></svg>
        <div style={{ fontSize: 150, fontWeight: 900, letterSpacing: 8, marginTop: 10 }}>NECTAR</div>
        <div style={{ fontSize: 30, letterSpacing: 10, opacity: 0.75 }}>EVERY SIP, A NEW EXPERIENCE.</div>
        <div style={{ display: "flex", gap: 14, marginTop: 44 }}>
          {colors.map((c) => <div key={c} style={{ width: 54, height: 54, borderRadius: 54, background: c, border: "3px solid rgba(245,240,227,0.35)" }} />)}
        </div>
      </div>
    ),
    size,
  );
}
