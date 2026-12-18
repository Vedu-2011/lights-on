/** The dark share card every page's opengraph-image uses (next/og, 1200×630). */
import { ImageResponse } from "next/og";
import type { ShareText } from "./share";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

const INK = "#0D141C";
const INK_2 = "#162130";
const PAPER = "#F3EFE6";
const LAMP = "#F5B544";
const MUTED = "#93A1AF";

/** Long sentences get a smaller size so they never spill off the card. */
function sentenceSize(s: string): number {
  if (s.length > 190) return 40;
  if (s.length > 130) return 48;
  return 58;
}

export function shareImage(t: ShareText): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: INK,
          color: PAPER,
          padding: "56px 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: LAMP, boxShadow: `0 0 28px ${LAMP}` }} />
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>Lights On</div>
          <div style={{ fontSize: 22, color: LAMP, marginLeft: "auto" }}>lights-on-theta.vercel.app</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 28, color: LAMP }}>{t.kicker}</div>
          <div style={{ display: "flex", fontSize: sentenceSize(t.sentence), lineHeight: 1.18, fontWeight: 600, letterSpacing: -0.5 }}>
            {t.sentence}
          </div>
        </div>
        {t.foot ? (
          <div
            style={{
              display: "flex",
              background: INK_2,
              borderRadius: 14,
              padding: "16px 24px",
              fontSize: 22,
              color: MUTED,
            }}
          >
            {t.foot}
          </div>
        ) : (
          <div style={{ display: "flex", height: 58 }} />
        )}
      </div>
    ),
    OG_SIZE,
  );
}
