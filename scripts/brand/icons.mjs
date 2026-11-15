// Renders the favicon set from app/icon.svg (the navy tile with the white V):
//   app/favicon.ico    16/32/48 px, PNG-in-ICO, for browsers that ask for /favicon.ico
//   app/apple-icon.png 180 px, for iOS home screens (no transparency, so the tile is square)
// Usage: npm run brand:icons
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("app/icon.svg");
const png = (size, opts = {}) => sharp(svg, { density: 1200 }).resize(size, size).flatten(opts.background ? { background: opts.background } : false).png({ compressionLevel: 9 }).toBuffer();

// ICO: 6-byte header, one 16-byte directory entry per image, then the PNG bytes.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(s)));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(images.length, 4);
let offset = 6 + 16 * images.length;
const entries = images.map((img, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(sizes[i] % 256, 0); // width (0 = 256)
  e.writeUInt8(sizes[i] % 256, 1); // height
  e.writeUInt8(0, 2); // palette
  e.writeUInt8(0, 3); // reserved
  e.writeUInt16LE(1, 4); // color planes
  e.writeUInt16LE(32, 6); // bits per pixel
  e.writeUInt32LE(img.length, 8);
  e.writeUInt32LE(offset, 12);
  offset += img.length;
  return e;
});
await writeFile("app/favicon.ico", Buffer.concat([header, ...entries, ...images]));
process.stdout.write("wrote app/favicon.ico\n");

// iOS draws its own rounded corners; fill the transparent corners with navy.
await writeFile("app/apple-icon.png", await png(180, { background: "#0B2545" }));
process.stdout.write("wrote app/apple-icon.png\n");
