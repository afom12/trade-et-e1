const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

async function main() {
  const root = process.cwd();
  const outputDir = path.join(root, 'public', 'icons');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // 1. Tesbinn
  // Source: public/logo-only/Tesbinn-short-logo.png
  console.log('1. Processing Tesbinn...');
  const tesbinnSrc = path.join(root, 'public', 'logo-only', 'Tesbinn-short-logo.png');
  const tesbinnTrimmed = await sharp(tesbinnSrc).trim().toBuffer();
  await sharp(tesbinnTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(outputDir, 'tesbinn.png'));
  await sharp(tesbinnTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 95 })
    .toFile(path.join(outputDir, 'tesbinn.webp'));
  console.log('✅ Tesbinn created');

  // 2. Enisra
  // Source: public/logo-only/Enisra-short-logo.png
  console.log('2. Processing Enisra...');
  const enisraSrc = path.join(root, 'public', 'logo-only', 'Enisra-short-logo.png');
  const enisraTrimmed = await sharp(enisraSrc).trim().toBuffer();
  await sharp(enisraTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(outputDir, 'enisra.png'));
  await sharp(enisraTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 95 })
    .toFile(path.join(outputDir, 'enisra.webp'));
  console.log('✅ Enisra created');

  // 3. Buna Tale
  // Source: public/company-logos/Buna-Tale.png
  console.log('3. Processing Buna Tale...');
  const bunaSrc = path.join(root, 'public', 'company-logos', 'Buna-Tale.png');
  const bunaMeta = await sharp(bunaSrc).metadata();
  console.log('Buna Tale dimensions:', bunaMeta.width, 'x', bunaMeta.height);
  const emblemWidth = Math.min(bunaMeta.height, Math.floor(bunaMeta.width * 0.4));
  const bunaCropped = await sharp(bunaSrc)
    .extract({ left: 0, top: 0, width: emblemWidth, height: bunaMeta.height })
    .toBuffer();
  const bunaTrimmed = await sharp(bunaCropped).trim().toBuffer();
  await sharp(bunaTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(outputDir, 'bunatale.png'));
  await sharp(bunaTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 95 })
    .toFile(path.join(outputDir, 'bunatale.webp'));
  console.log('✅ Buna Tale created');

  // 4. Tradex TV
  // Source: public/logo-only/Tradex-short-logo.png
  console.log('4. Processing Tradex TV...');
  const tradexSrc = path.join(root, 'public', 'logo-only', 'Tradex-short-logo.png');
  const tradexMeta = await sharp(tradexSrc).metadata();
  console.log('Tradex dimensions:', tradexMeta.width, 'x', tradexMeta.height);
  const tvLeft = Math.floor(tradexMeta.width * 0.64);
  const tvWidth = tradexMeta.width - tvLeft;
  const tradexCropped = await sharp(tradexSrc)
    .extract({ left: tvLeft, top: 0, width: tvWidth, height: tradexMeta.height })
    .toBuffer();
  const tradexTrimmed = await sharp(tradexCropped).trim().toBuffer();
  await sharp(tradexTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(outputDir, 'tradextv.png'));
  await sharp(tradexTrimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 95 })
    .toFile(path.join(outputDir, 'tradextv.webp'));
  console.log('✅ Tradex TV created');

  console.log('🎉 Successfully created all real brand icons in public/icons/!');
}

main().catch(console.error);
