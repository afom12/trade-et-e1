const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

async function processNavbarLogo() {
  const root = process.cwd();
  const src = 'C:\\Users\\Developer\\.gemini\\antigravity-ide\\brain\\80d9257f-bc3c-4fb1-b973-a983864be662\\.user_uploaded\\media_1788426733656.png';
  
  const meta = await sharp(src).metadata();
  console.log('Source logo dimensions:', meta.width, 'x', meta.height);
  
  const trimmed = await sharp(src).trim().toBuffer();
  
  // Create 128x128 crisp PNG
  await sharp(trimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(root, 'public', 'icons', 'trade-ethiopia-logo.png'));

  // Create 128x128 crisp WebP
  await sharp(trimmed)
    .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 95 })
    .toFile(path.join(root, 'public', 'icons', 'trade-ethiopia-logo.webp'));

  // Also create a 256x256 high-res version for retina
  await sharp(trimmed)
    .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ quality: 95, compressionLevel: 9 })
    .toFile(path.join(root, 'public', 'trade-ethiopia-logo.png'));

  console.log('✅ Generated navbar brand logo files!');
}

processNavbarLogo().catch(console.error);
