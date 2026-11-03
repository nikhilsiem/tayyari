// Finds the line where the lips meet in a portrait (the darkest row near the mouth box) and
// prints a suggested mouth.cy. Usage: node scripts/find-lip-line.mjs public/avatar/vigya.jpg 0.523 0.487
import sharp from "sharp";
const [file, cxArg = "0.5", cyArg = "0.5"] = process.argv.slice(2);
const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, cx = +cxArg, cy = +cyArg;
let best = { y: 0, v: Infinity };
const rows = [];
for (let y = Math.round((cy - 0.06) * H); y <= Math.round((cy + 0.06) * H); y++) {
  let sum = 0, n = 0;
  for (let x = Math.round((cx - 0.04) * W); x <= Math.round((cx + 0.04) * W); x++) { sum += data[y * W + x]; n++; }
  const v = sum / n;
  rows.push([y, v]);
  if (v < best.v) best = { y, v };
}
console.log(JSON.stringify({ width: W, height: H, lipLineY: best.y, cy: +(best.y / H).toFixed(4) }));
