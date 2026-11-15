// Renders PNG copies of the brand SVGs for email clients (Gmail/Outlook block SVG).
// Usage: npm run brand:email-png
import sharp from "sharp";

const jobs = [{ src: "public/brand/logo-white.svg", out: "public/brand/logo-white.png", width: 360 }];

for (const { src, out, width } of jobs) {
  await sharp(src, { density: 600 }).resize({ width }).png({ compressionLevel: 9 }).toFile(out);
  process.stdout.write(`wrote ${out}\n`);
}
