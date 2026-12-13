#!/usr/bin/env node
// Builds a print-ready yard sign from sign.config.json.
// Output: out/sign-<w>x<h>.pdf (vector, with bleed) and out/sign-<w>x<h>.png (300 DPI, with bleed),
// plus out/sign-<w>x<h>-proof.png (trim + safe-area guides, for checking only; do not print).
// `--final` refuses to build while placeholders remain.
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('@playwright/test')); }

const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'sign.config.json'), 'utf8'));
const FINAL = process.argv.includes('--final');
const isPlaceholder = (s) => /TBD|example|555-01/i.test(s);
const placeholders = ['url', 'phone'].filter((k) => isPlaceholder(cfg[k]));
if (FINAL && placeholders.length) {
  console.error(`Refusing --final: placeholder values in ${placeholders.join(', ')}. Edit sign.config.json.`);
  process.exit(1);
}

const C = { ink: '#1f2421', muted: '#4c524e', accent: '#1f5c4a', soft: '#f4f5f3' };
const W = cfg.widthIn, H = cfg.heightIn, B = cfg.bleedIn;
const PW = W + 2 * B, PH = H + 2 * B;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function html(qrSvg, proof) {
  const S = 0.75; // safe margin inside trim, inches
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: ${PW}in ${PH}in; margin: 0 }
  * { box-sizing: border-box; margin: 0; padding: 0 }
  html, body { width: ${PW}in; height: ${PH}in }
  body { font-family: 'Inter', sans-serif; color: ${C.ink}; background: #fff; overflow: hidden;
         display: flex; flex-direction: column; position: relative;
         -webkit-print-color-adjust: exact; print-color-adjust: exact }
  .fit { white-space: nowrap; line-height: 1; display: inline-block }
  .top { padding: ${B + S}in ${B + S}in 0.45in; display: flex; justify-content: center }
  .headline { font-weight: 800; letter-spacing: -0.02em; line-height: 0.74 }
  .band { background: ${C.accent}; color: #fff; padding: 0.55in ${B + S}in 0.62in; display: flex; justify-content: center }
  .feature { font-weight: 800; letter-spacing: 0.005em; line-height: 0.74 }
  .bottom { flex: 1; padding: 0.5in ${B + S}in ${B + S}in; display: flex; align-items: center; justify-content: space-between; gap: 0.8in }
  .contact { width: ${W - 2 * S - cfg.qrSizeIn - 0.8}in; flex: none; display: flex; flex-direction: column; align-items: flex-start; gap: 0.3in }
  .sub { font-weight: 600; color: ${C.muted} }
  .phone { font-weight: 800; letter-spacing: -0.015em }
  .calltext { font-weight: 700; font-size: 0.62in; color: ${C.accent}; text-transform: uppercase; letter-spacing: 0.08em }
  .qr { display: flex; flex-direction: column; align-items: center; gap: 0.15in }
  .qr svg { width: ${cfg.qrSizeIn}in; height: ${cfg.qrSizeIn}in; display: block }
  .qrcap { font-weight: 600; font-size: 0.34in; color: ${C.muted}; white-space: nowrap }
  .guide { position: absolute; border: 0.02in dashed; pointer-events: none }
  </style></head><body>
  <div class="top"><div class="fit headline" data-w="${W - 2 * S}" data-max="6">${esc(cfg.headline)}</div></div>
  <div class="band"><div class="fit feature" data-w="${W - 2 * S}" data-max="3.2">${esc(cfg.feature)}</div></div>
  <div class="bottom">
    <div class="contact" id="contact">
      <div class="fit sub" data-w="contact" data-max="0.72">${esc(cfg.subline)}</div>
      <div class="fit phone" data-w="contact" data-max="2.6">${esc(cfg.phone)}</div>
      <div class="calltext">Call or text</div>
    </div>
    <div class="qr">${qrSvg}<div class="qrcap">${esc(cfg.qrCaption)}</div></div>
  </div>
  ${proof ? `<div class="guide" style="left:${B}in;top:${B}in;width:${W}in;height:${H}in;border-color:red"></div>
             <div class="guide" style="left:${B + S}in;top:${B + S}in;width:${W - 2 * S}in;height:${H - 2 * S}in;border-color:#0a0"></div>` : ''}
  <script>
    // Size each .fit line to fill its target width (in inches, or the width of an element id), capped at data-max inches.
    document.fonts.ready.then(() => {
      for (const el of document.querySelectorAll('.fit')) {
        const w = el.dataset.w;
        const target = isNaN(+w) ? document.getElementById(w).clientWidth : +w * 96;
        el.style.fontSize = '100px';
        const size = Math.min(100 * target / el.scrollWidth, +el.dataset.max * 96);
        el.style.fontSize = size + 'px';
      }
      document.body.dataset.ready = '1';
    });
  </script>
  </body></html>`;
}

// Stamp a pHYs chunk so print software reads the PNG as `dpi` (Chromium leaves it out).
function setPngDpi(file, dpi) {
  const zlib = require('zlib');
  const buf = fs.readFileSync(file);
  const ppm = Math.round(dpi / 0.0254);
  const data = Buffer.alloc(9); data.writeUInt32BE(ppm, 0); data.writeUInt32BE(ppm, 4); data[8] = 1;
  const type = Buffer.from('pHYs');
  const chunk = Buffer.alloc(21); chunk.writeUInt32BE(9, 0); type.copy(chunk, 4); data.copy(chunk, 8);
  chunk.writeUInt32BE(zlib.crc32(Buffer.concat([type, data])) >>> 0, 17);
  const ihdrEnd = 8 + 25; // signature + IHDR chunk
  fs.writeFileSync(file, Buffer.concat([buf.subarray(0, ihdrEnd), chunk, buf.subarray(ihdrEnd)]));
}

(async () => {
  // Vector QR, error correction Q (survives dirt/scratches).
  const qrSvg = await QRCode.toString(cfg.url, { type: 'svg', errorCorrectionLevel: 'Q', margin: 1, // the white sign itself supplies the rest of the quiet zone
    color: { dark: C.ink, light: '#ffffff' } });
  const outDir = path.join(__dirname, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.join(outDir, `sign-${W}x${H}`);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: Math.round(PW * 96), height: Math.round(PH * 96) } });
  await page.setContent(html(qrSvg, false), { waitUntil: 'load' });
  await page.waitForSelector('body[data-ready]');
  await page.pdf({ path: `${base}-raw.pdf`, width: `${PW}in`, height: `${PH}in`, printBackground: true, pageRanges: '1' });

  const scale = cfg.dpi / 96;
  const ctx = await browser.newContext({ viewport: { width: Math.round(PW * 96), height: Math.round(PH * 96) }, deviceScaleFactor: scale });
  const p2 = await ctx.newPage();
  await p2.setContent(html(qrSvg, false), { waitUntil: 'load' });
  await p2.waitForSelector('body[data-ready]');
  await p2.screenshot({ path: `${base}.png` });
  setPngDpi(`${base}.png`, cfg.dpi);

  const proofCtx = await browser.newContext({ viewport: { width: Math.round(PW * 96), height: Math.round(PH * 96) }, deviceScaleFactor: 1 });
  const p3 = await proofCtx.newPage();
  await p3.setContent(html(qrSvg, true), { waitUntil: 'load' });
  await p3.waitForSelector('body[data-ready]');
  await p3.screenshot({ path: `${base}-proof.png` });
  await browser.close();

  // Convert text to outlines (no fonts in the file) so any print RIP renders it exactly.
  const { execFileSync } = require('child_process');
  try {
    execFileSync('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dNoOutputFonts', '-sDEVICE=pdfwrite',
      `-sOutputFile=${base}.pdf`, `${base}-raw.pdf`]);
    fs.unlinkSync(`${base}-raw.pdf`);
  } catch (e) {
    fs.renameSync(`${base}-raw.pdf`, `${base}.pdf`);
    console.warn('Ghostscript not found: PDF keeps embedded fonts instead of outlines.');
  }

  console.log(`QR -> ${cfg.url}`);
  console.log(`Wrote ${base}.pdf, ${base}.png, ${base}-proof.png`);
  if (placeholders.length) console.warn(`DRAFT: placeholders still in ${placeholders.join(', ')}. Run \`npm run final\` once they are filled in.`);
})();
