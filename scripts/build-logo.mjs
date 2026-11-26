// Cuts the white shark out of the source artwork and renders the logo and app icons.
// Usage: node scripts/build-logo.mjs <source.jpg>
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("Pfad zum Quellbild fehlt");

const ORANGE = { r: 255, g: 107, b: 53 };

const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const out = Buffer.alloc(width * height * 4);
let minX = width, minY = height, maxX = 0, maxY = 0;

for (let i = 0; i < width * height; i++) {
  const g = data[i * channels + 1];
  const b = data[i * channels + 2];
  // White has high green and blue; the orange and black backgrounds do not.
  const a = Math.max(0, Math.min(1, (Math.min(g, b) - 70) / 150));
  out[i * 4] = 255;
  out[i * 4 + 1] = 255;
  out[i * 4 + 2] = 255;
  out[i * 4 + 3] = Math.round(a * 255);
  if (a > 0.5) {
    const x = i % width, y = Math.floor(i / width);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
}

const pad = 4;
const crop = {
  left: Math.max(0, minX - pad),
  top: Math.max(0, minY - pad),
  width: Math.min(width, maxX + pad) - Math.max(0, minX - pad),
  height: Math.min(height, maxY + pad) - Math.max(0, minY - pad),
};
const shark = await sharp(out, { raw: { width, height, channels: 4 } }).extract(crop).png().toBuffer();
await sharp(shark).toFile("public/shark.png");

async function icon(size, file, scale = 0.72) {
  const inner = Math.round(size * scale);
  const mark = await sharp(shark).resize(inner, inner, { fit: "inside" }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: ORANGE } })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toFile(file);
}

await icon(180, "public/icon-180.png");
await icon(192, "public/icon-192.png");
await icon(512, "public/icon-512.png");
await icon(512, "public/icon-maskable-512.png", 0.56);
console.log("shark", crop.width, "x", crop.height);
