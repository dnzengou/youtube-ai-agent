import { ImageResponse } from "next/og";
import { shares } from "@/lib/shares";
import { store } from "@/lib/store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FORMAT_LABEL: Record<string, string> = {
  linkedin: "LinkedIn post",
  x: "X thread",
  newsletter: "Newsletter",
  shorts: "Shorts script",
};

export default async function OG({ params }: { params: { id: string } }) {
  const s = await shares.get(params.id);
  if (!s) {
    return new ImageResponse(
      <div style={{ ...center, background: "#0B0D10", color: "#F7F7F5", fontSize: 48 }}>
        Veriscope
      </div>,
      size,
    );
  }
  const doc = await store.get(s.video_id);
  const label = FORMAT_LABEL[s.format] ?? s.format;
  const excerpt = s.content
    .replace(/\[t=\d+(?:\.\d+)?\]/g, "")
    .trim()
    .slice(0, 160);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0B0D10",
          color: "#F7F7F5",
          fontFamily: "system-ui",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22, opacity: 0.7, letterSpacing: 2 }}>
          <span>VERISCOPE · {label.toUpperCase()}</span>
          <span style={{ color: "#1A6CFF" }}>veri · scope</span>
        </div>

        <div style={{ fontSize: 44, lineHeight: 1.2, fontWeight: 600, maxWidth: 1000 }}>
          {doc?.title ? truncate(doc.title, 110) : "Draft from a video"}
        </div>

        <div style={{ fontSize: 24, lineHeight: 1.4, opacity: 0.85, maxWidth: 1000 }}>
          {excerpt}{excerpt.length >= 160 ? "…" : ""}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, opacity: 0.6 }}>
          <span>Agents draft. Humans sign.</span>
          <span>desiredsolutions.me</span>
        </div>
      </div>
    ),
    size,
  );
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

const center = {
  width: "100%",
  height: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
} as const;
