// Minimal PDF content-stream → SVG path extractor, used to lift the vector brand
// artwork out of the packaging PDFs in /pdf-source. It handles exactly what those
// Illustrator exports use: paths (m/l/c/v/y/h/re), fills/strokes, CTM (q/Q/cm),
// CMYK/RGB/gray colours and clip+shading panels. Text and raster images are skipped.
import fs from "node:fs";
import zlib from "node:zlib";

const cmykToHex = (c, m, y, k) =>
  "#" +
  [c, m, y]
    .map((v) => Math.round(255 * (1 - v) * (1 - k)).toString(16).padStart(2, "0"))
    .join("");
const grayToHex = (g) => "#" + Math.round(g * 255).toString(16).padStart(2, "0").repeat(3);
const rgbToHex = (r, g, b) =>
  "#" + [r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
const mul = (a, b) => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4],
  a[4] * b[1] + a[5] * b[3] + b[5],
];

function readPageContent(pdfPath) {
  const buf = fs.readFileSync(pdfPath);
  const src = buf.toString("latin1");
  const contentsId = src.match(/\/Contents (\d+) 0 R/)[1];
  const mediaBox = src.match(/\/MediaBox\[([^\]]+)\]/)[1].trim().split(/\s+/).map(Number);
  const re = new RegExp(`(?:^|[^\\d])${contentsId} 0 obj\\s*(<<(?:(?!endobj)[\\s\\S])*?>>)\\s*stream\\r?\\n`);
  const m = re.exec(src);
  const start = m.index + m[0].length;
  const data = buf.subarray(start, src.indexOf("endstream", start));
  const text = (m[1].includes("FlateDecode") ? zlib.inflateSync(data) : data).toString("latin1");
  return { text, height: mediaBox[3] };
}

/**
 * Returns the painted paths of page 1 in SVG user space (y flipped, absolute coords).
 * @returns {{d:string, fill:string|null, stroke:string|null, strokeWidth:number, bbox:number[]}[]}
 */
export function extractPaths(pdfPath) {
  const { text, height } = readPageContent(pdfPath);
  const tokens = text.match(/\((?:\\.|[^\\)])*\)|<<|>>|\[|\]|\/[^\s/[\]()<>]+|[^\s/[\]()<>]+/g) ?? [];
  let ctm = [1, 0, 0, 1, 0, 0];
  let gs = { fill: "#000000", stroke: "#000000", lw: 1, clip: null };
  const stack = [];
  const out = [];
  let d = [];
  let bbox = null;
  let operands = [];
  let cur = [0, 0];
  let inText = false;
  let pendingClip = false;

  const pt = (x, y) => {
    const X = ctm[0] * x + ctm[2] * y + ctm[4];
    const Y = height - (ctm[1] * x + ctm[3] * y + ctm[5]);
    bbox = bbox
      ? [Math.min(bbox[0], X), Math.min(bbox[1], Y), Math.max(bbox[2], X), Math.max(bbox[3], Y)]
      : [X, Y, X, Y];
    return `${X.toFixed(2)} ${Y.toFixed(2)}`;
  };
  const paint = (fill, stroke) => {
    if (d.length) {
      const scale = Math.sqrt(Math.abs(ctm[0] * ctm[3] - ctm[1] * ctm[2]));
      out.push({
        d: d.join(""),
        fill: fill ? gs.fill : null,
        stroke: stroke ? gs.stroke : null,
        strokeWidth: stroke ? gs.lw * scale : 0,
        bbox,
      });
    }
    d = [];
    bbox = null;
  };

  for (const t of tokens) {
    if (/^[-+.\d]/.test(t) || "/([]<>".includes(t[0])) {
      operands.push(t);
      continue;
    }
    const n = operands.map(Number);
    operands = [];
    if (inText) {
      if (t === "ET") inText = false;
      continue;
    }
    switch (t) {
      case "BT": inText = true; break;
      case "q": stack.push([ctm, { ...gs }]); break;
      case "Q": [ctm, gs] = stack.pop(); break;
      case "cm": ctm = mul(n, ctm); break;
      case "w": gs.lw = n[0]; break;
      case "k": gs.fill = cmykToHex(...n); break;
      case "K": gs.stroke = cmykToHex(...n); break;
      case "g": gs.fill = grayToHex(n[0]); break;
      case "G": gs.stroke = grayToHex(n[0]); break;
      case "rg": gs.fill = rgbToHex(...n); break;
      case "RG": gs.stroke = rgbToHex(...n); break;
      case "m": d.push("M" + pt(n[0], n[1])); cur = [n[0], n[1]]; break;
      case "l": d.push("L" + pt(n[0], n[1])); cur = [n[0], n[1]]; break;
      case "c": d.push(`C${pt(n[0], n[1])} ${pt(n[2], n[3])} ${pt(n[4], n[5])}`); cur = [n[4], n[5]]; break;
      case "v": d.push(`C${pt(cur[0], cur[1])} ${pt(n[0], n[1])} ${pt(n[2], n[3])}`); cur = [n[2], n[3]]; break;
      case "y": d.push(`C${pt(n[0], n[1])} ${pt(n[2], n[3])} ${pt(n[2], n[3])}`); cur = [n[2], n[3]]; break;
      case "h": d.push("Z"); break;
      case "re": {
        const [x, y, w, h] = n;
        d.push(`M${pt(x, y)}L${pt(x + w, y)}L${pt(x + w, y + h)}L${pt(x, y + h)}Z`);
        break;
      }
      case "f": case "F": case "f*": paint(true, false); break;
      case "S": paint(false, true); break;
      case "s": d.push("Z"); paint(false, true); break;
      case "B": case "B*": paint(true, true); break;
      case "b": case "b*": d.push("Z"); paint(true, true); break;
      case "W": case "W*": pendingClip = true; break;
      case "n":
        if (pendingClip) gs.clip = { d: d.join(""), bbox };
        pendingClip = false;
        d = [];
        bbox = null;
        break;
      // Illustrator exports the solid navy panels as clip + shading; treat as a navy fill.
      case "sh":
        if (gs.clip) out.push({ d: gs.clip.d, fill: "#0e2340", stroke: null, strokeWidth: 0, bbox: gs.clip.bbox });
        break;
      default: break;
    }
  }
  return out;
}
