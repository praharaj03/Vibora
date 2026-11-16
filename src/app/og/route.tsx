import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#0b0b0e",
          color: "#f4f1ff",
          padding: "64px 78px",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundImage:
            "radial-gradient(ellipse at 100% 0%, #38224d, #0b0b0e 72%)",
        }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 68,
              height: 68,
              borderRadius: 20,
              background: "#877eff",
              fontSize: 49,
              fontWeight: 700,
            }}>
            V
          </div>
          <span style={{ fontSize: 43, fontWeight: 700 }}>Vibora</span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 79,
            letterSpacing: "-0.045em",
            lineHeight: 1.12,
            fontWeight: 700,
          }}>
          <span>Share your world.</span>
          <span style={{ color: "#b8a7ff" }}>Find your people.</span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 24,
            color: "#b7aec7",
          }}>
          <span>Photos. Videos. Everyday connection.</span>
          <span>Made for connection.</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
