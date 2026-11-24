import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * Default social share image for every public page (pages with their own image
 * override it). Navy brand panel with the logo, the headline and the assembled
 * shaft photo. The text is English for both locales: the image renderer can't
 * shape Persian script reliably.
 */
export const alt = "Vortex: IATF 16949 certified CV joints, drive shafts and tripods for wholesale buyers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const [logo, shaft] = await Promise.all([
    readFile(join(process.cwd(), "public/brand/logo-white.png"), "base64"),
    readFile(join(process.cwd(), "public/images/hero/shaft-1.png"), "base64").catch(() => null),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "64px 72px",
          color: "#ffffff",
          backgroundColor: "#0b2545",
          backgroundImage: "radial-gradient(70% 70% at 70% 85%, #1565c0 0%, rgba(21,101,192,0) 70%)",
        }}
      >
        <img src={`data:image/png;base64,${logo}`} alt="" height={56} style={{ height: 56, objectFit: "contain", alignSelf: "flex-start" }} />
        {/* Text sits in the top half; the shaft runs along the bottom edge, below it. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 780, marginTop: 52 }}>
          <div style={{ fontSize: 22, letterSpacing: 4, color: "#90caf9", textTransform: "uppercase" }}>IATF 16949 · CV joints · Drive shafts · Tripods</div>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.05 }}>Drivetrain parts for wholesale buyers.</div>
        </div>
        {shaft ? (
          <img src={`data:image/png;base64,${shaft}`} alt="" width={980} height={327} style={{ width: 980, height: 327, objectFit: "contain", position: "absolute", right: -30, bottom: -50 }} />
        ) : (
          <div style={{ height: 6, width: 160, marginTop: 40, backgroundColor: "#d32f2f" }} />
        )}
      </div>
    ),
    size,
  );
}
