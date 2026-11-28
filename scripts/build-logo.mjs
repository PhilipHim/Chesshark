// Cuts the shark out of a white-on-black source, colours it coral, and writes
// the transparent mark plus the home-screen icons on the app background.
// Usage: node scripts/build-logo.mjs <source.jpg>
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("Pfad zum Quellbild fehlt");

const CORAL = { r: 255, g: 107, b: 53 };
const CANVAS = { r: 3, g: 32, b: 61, alpha: 1 };

const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const out = Buffer.alloc(width * height * 4);
let minX = width, minY = height, maxX = 0, maxY = 0;

for (let i = 0; i < width * height; i++) {
  const l = Math.max(data[i * channels], data[i * channels + 1], data[i * channels + 2]);
  const a = Math.max(0, Math.min(1, (l - 24) / 200));
  out[i * 4] = CORAL.r;
  out[i * 4 + 1] = CORAL.g;
  out[i * 4 + 2] = CORAL.b;
  out[i * 4 + 3] = Math.round(a * 255);
  if (a > 0.4) {
    const x = i % width, y = Math.floor(i / width);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
}

const pad = 8;
const crop = {
  left: Math.max(0, minX - pad),
  top: Math.max(0, minY - pad),
  width: Math.min(width, maxX + pad) - Math.max(0, minX - pad),
  height: Math.min(height, maxY + pad) - Math.max(0, minY - pad),
};
const shark = await sharp(out, { raw: { width, height, channels: 4 } }).extract(crop).png().toBuffer();
await sharp(shark).toFile("public/shark.png");

async function icon(size, file, scale = 0.78) {
  const inner = Math.round(size * scale);
  const mark = await sharp(shark).resize(inner, inner, { fit: "inside" }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: CANVAS } })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toFile(file);
}

await icon(180, "public/icon-180.png");
await icon(192, "public/icon-192.png");
await icon(512, "public/icon-512.png");
await icon(512, "public/icon-maskable-512.png", 0.62);
console.log("shark", crop.width, "x", crop.height);
