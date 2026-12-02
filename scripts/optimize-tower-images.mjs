import sharp from "sharp";
import { readdir, mkdir, stat } from "node:fs/promises";
import path from "node:path";

const directory = path.resolve("public/media/tower");
await mkdir(path.join(directory, "optimized"), { recursive: true });
let originalBytes = 0;
let thumbnailBytes = 0;
for (const file of (await readdir(directory)).filter(name => name.endsWith(".jpg"))) {
  originalBytes += (await stat(path.join(directory, file))).size;
  for (const width of [480, 800, 1280]) {
    const target = path.join(directory, "optimized", `${path.parse(file).name}-${width}.webp`);
    await sharp(path.join(directory, file)).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: width === 1280 ? 85 : 72, effort: 5 }).toFile(target);
    if (width === 480) thumbnailBytes += (await stat(target)).size;
  }
}
console.log(JSON.stringify({ originalBytes, thumbnailBytes, thumbnailReduction: `${Math.round((1 - thumbnailBytes / originalBytes) * 100)}%` }));
