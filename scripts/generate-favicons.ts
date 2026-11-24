import sharp from "sharp";
import fs from "fs";
import path from "path";

async function generateFavicons() {
  console.log("🎨 Generating official Ameer Perfumes favicon and app icons...");

  const sourceLogo = path.join(process.cwd(), "public", "images", "logo.png");
  if (!fs.existsSync(sourceLogo)) {
    throw new Error(`Source logo not found at: ${sourceLogo}`);
  }

  // 1. Generate ICO sizes: 16x16, 32x32, 48x48
  const icoSizes = [16, 32, 48];
  const images: { width: number; height: number; buffer: Buffer }[] = [];

  for (const s of icoSizes) {
    const buffer = await sharp(sourceLogo)
      .resize(s, s, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();
    images.push({ width: s, height: s, buffer });
  }

  // Build multi-size Windows ICO container with embedded PNGs
  const headerLen = 6;
  const dirEntryLen = 16;
  const totalHeaderLen = headerLen + dirEntryLen * images.length;
  let currentOffset = totalHeaderLen;
  const entries: { width: number; height: number; size: number; offset: number; buffer: Buffer }[] = [];

  for (const img of images) {
    entries.push({
      width: img.width >= 256 ? 0 : img.width,
      height: img.height >= 256 ? 0 : img.height,
      size: img.buffer.length,
      offset: currentOffset,
      buffer: img.buffer,
    });
    currentOffset += img.buffer.length;
  }

  const icoBuffer = Buffer.alloc(currentOffset);
  icoBuffer.writeUInt16LE(0, 0); // reserved
  icoBuffer.writeUInt16LE(1, 2); // type = 1 (icon)
  icoBuffer.writeUInt16LE(images.length, 4); // count

  entries.forEach((e, idx) => {
    const pos = headerLen + idx * dirEntryLen;
    icoBuffer.writeUInt8(e.width, pos);
    icoBuffer.writeUInt8(e.height, pos + 1);
    icoBuffer.writeUInt8(0, pos + 2); // color count
    icoBuffer.writeUInt8(0, pos + 3); // reserved
    icoBuffer.writeUInt16LE(1, pos + 4); // planes
    icoBuffer.writeUInt16LE(32, pos + 6); // bits per pixel
    icoBuffer.writeUInt32LE(e.size, pos + 8); // size
    icoBuffer.writeUInt32LE(e.offset, pos + 12); // offset
    e.buffer.copy(icoBuffer, e.offset);
  });

  // Write to src/app/favicon.ico and public/favicon.ico
  fs.writeFileSync(path.join(process.cwd(), "src", "app", "favicon.ico"), icoBuffer);
  fs.writeFileSync(path.join(process.cwd(), "public", "favicon.ico"), icoBuffer);
  console.log("✅ Written src/app/favicon.ico & public/favicon.ico (Multi-size 16x16, 32x32, 48x48)");

  // 2. Generate src/app/icon.png (512x512) and public/icon.png (192x192)
  const icon512 = await sharp(sourceLogo)
    .resize(512, 512, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(process.cwd(), "src", "app", "icon.png"), icon512);

  const icon192 = await sharp(sourceLogo)
    .resize(192, 192, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(process.cwd(), "public", "icon.png"), icon192);
  console.log("✅ Written src/app/icon.png (512x512) & public/icon.png (192x192)");

  // 3. Generate Apple Touch Icon (180x180)
  const apple180 = await sharp(sourceLogo)
    .resize(180, 180, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  fs.writeFileSync(path.join(process.cwd(), "src", "app", "apple-icon.png"), apple180);
  fs.writeFileSync(path.join(process.cwd(), "public", "apple-icon.png"), apple180);
  console.log("✅ Written src/app/apple-icon.png & public/apple-icon.png (180x180)");

  console.log("\n🎉 All favicon and icon assets generated successfully!");
}

generateFavicons().catch((err) => {
  console.error("❌ Failed to generate favicons:", err);
  process.exit(1);
});
