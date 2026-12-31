/* tools/brand.js - saves the pictures drawn by brand/index.html to brand/out/.
 *   node brand.js
 * Uses headless Edge/Chrome like the recorder. Run it on Windows or macOS, where
 * the title font (Arial Black) is installed; other systems use a fallback. */
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const sharp = require('sharp');
const { ROOT, launch } = require('./browser');

/** An .ico is a small directory followed by the PNG files themselves. */
function ico(images) {
  const head = Buffer.alloc(6 + images.length * 16);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach(({ w, png }, i) => {
    const o = 6 + i * 16;
    head[o] = head[o + 1] = w; // width, height
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); // planes, bits per pixel
    head.writeUInt32LE(png.length, o + 8); head.writeUInt32LE(at, o + 12);
    at += png.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.png)]);
}

(async () => {
  const out = path.join(ROOT, 'brand', 'out');
  fs.mkdirSync(out, { recursive: true });
  const browser = await launch(), problems = [];
  try {
    const page = await browser.newPage();
    page.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) problems.push(m.text()); });
    page.on('pageerror', (e) => problems.push(e.stack || String(e)));
    await page.goto(pathToFileURL(path.join(ROOT, 'brand', 'index.html')).href);
    const list = await page.evaluate(() => (window.TL_BRAND || []).map(({ canvas, ...a }) => ({ ...a, data: canvas.toDataURL('image/png').split(',')[1] })));
    if (!list.length) throw new Error('brand/index.html drew nothing: ' + problems.join(' | '));
    const icons = [];
    for (const a of list) {
      const png = await sharp(Buffer.from(a.data, 'base64')).png({ compressionLevel: 9 }).toBuffer();
      const m = await sharp(png).metadata();
      if (m.width !== a.w || m.height !== a.h) throw new Error(`${a.file} is ${m.width}x${m.height}, expected ${a.w}x${a.h}`);
      if (a.ico) icons.push({ w: a.w, png });
      if (!a.file.endsWith('.png')) continue;
      fs.writeFileSync(path.join(out, a.file), png);
      console.log(`brand/out/${a.file.padEnd(22)} ${m.width}x${m.height}  ${(png.length / 1024).toFixed(0)} KB`);
    }
    icons.sort((a, b) => a.w - b.w);
    fs.writeFileSync(path.join(out, 'favicon.ico'), ico(icons));
    console.log(`brand/out/${'favicon.ico'.padEnd(22)} ${icons.map((i) => i.w).join('/')}`);
  } finally { await browser.close(); }
  console.log('Browser console problems: ' + problems.length);
  problems.forEach((p) => console.log('  ' + p));
  if (problems.length) process.exitCode = 1;
})().catch((e) => { console.error('Export failed: ' + e.message); process.exit(1); });
