const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

async function measure() {
  const root = process.cwd();
  const outputDir = path.join(root, 'public', 'icons');

  // 1. Buna Tale:
  const bunaSrc = path.join(root, 'public', 'company-logos', 'Buna-Tale.png');
  const bunaMeta = await sharp(bunaSrc).metadata();
  console.log('Buna Tale dimensions:', bunaMeta.width, 'x', bunaMeta.height);
  
  // Emblem is between x=15 and x=505
  const bunaBuffer = await sharp(bunaSrc)
    .extract({ left: 15, top: 0, width: 490, height: bunaMeta.height })
    .trim()
    .toBuffer();

  await sharp(bunaBuffer)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(outputDir, 'bunatale.png'));
  await sharp(bunaBuffer)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 95 })
    .toFile(path.join(outputDir, 'bunatale.webp'));
  console.log('✅ Refined Buna Tale');

  // 2. Tradex TV:
  const tradexSrc = path.join(root, 'public', 'logo-only', 'Tradex-short-logo.png');
  const tradexMeta = await sharp(tradexSrc).metadata();
  console.log('Tradex dimensions:', tradexMeta.width, 'x', tradexMeta.height);
  
  // The TV on the right starts at x=3420
  const tvLeft = Math.floor(tradexMeta.width * 0.70);
  const tvWidth = tradexMeta.width - tvLeft;
  const tvBuffer = await sharp(tradexSrc)
    .extract({ left: tvLeft, top: 0, width: tvWidth, height: tradexMeta.height })
    .trim()
    .toBuffer();

  await sharp(tvBuffer)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(outputDir, 'tradextv.png'));
  await sharp(tvBuffer)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 95 })
    .toFile(path.join(outputDir, 'tradextv.webp'));
  console.log('✅ Refined Tradex TV');
}

measure().catch(console.error);
