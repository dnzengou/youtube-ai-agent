import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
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
          background: "#0B0D10",
          color: "#F7F7F5",
          fontFamily: "system-ui",
        }}
      >
        <div style={{ fontSize: 28, opacity: 0.6, letterSpacing: 2 }}>VERISCOPE</div>
        <div style={{ fontSize: 72, fontWeight: 600, lineHeight: 1.05 }}>
          The agent's verifiable lens on YouTube.
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, opacity: 0.6 }}>
          <span>REST · MCP · signed VideoDoc</span>
          <span>desiredsolutions.me</span>
        </div>
      </div>
    ),
    size,
  );
}
