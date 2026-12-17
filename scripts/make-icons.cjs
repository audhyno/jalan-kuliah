// Membuat ikon PNG (PWA & apple-touch) dari public/favicon.svg memakai Playwright.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const svg = fs.readFileSync(path.join(__dirname, '../public/favicon.svg'), 'utf8');
const targets = [
  { file: 'pwa-192.png', size: 192, pad: 0, radius: true },
  { file: 'pwa-512.png', size: 512, pad: 0, radius: true },
  { file: 'apple-touch-icon.png', size: 180, pad: 0, radius: false },
  { file: 'pwa-maskable-512.png', size: 512, pad: 0.12, radius: false },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const t of targets) {
    const inner = Math.round(t.size * (1 - t.pad * 2));
    const html = `<html><body style="margin:0;background:${t.radius ? 'transparent' : '#6366f1'};width:${t.size}px;height:${t.size}px;display:flex;align-items:center;justify-content:center">
      <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `).replace(t.radius ? 'rx="16"' : 'rx="16"', t.radius ? 'rx="16"' : 'rx="0"')}</div></body></html>`;
    await page.setViewportSize({ width: t.size, height: t.size });
    await page.setContent(html);
    await page.screenshot({ path: path.join(__dirname, '../public', t.file), omitBackground: t.radius });
    console.log('wrote', t.file);
  }
  await browser.close();
})();
