# Yard sign

24 x 18 in landscape (standard coroplast yard sign), 0.125 in bleed on every side, built from `sign.config.json`.

## Rebuild after the phone number or site URL is known
1. Edit `url` and `phone` in `sign.config.json`. Keep the URL short (for example `https://yourdomain.com`): a shorter URL makes a less dense QR code that scans from farther away.
2. `npm install` (once), then `npm run final`. `final` refuses to build while placeholder values remain.
3. Scan the QR on `out/sign-24x18.png` with a phone before sending to the printer.

Requires Node with Playwright (Chromium) and, for outlined text, Ghostscript (`apt-get install ghostscript`).

## Files for the print shop (`out/`)
- `sign-24x18.pdf`: vector, text converted to outlines, page 24.25 x 18.25 in including bleed. Send this one.
- `sign-24x18.png`: 7275 x 5475 px at 300 DPI including bleed, for shops that want a raster file.
- `sign-24x18-proof.png`: preview with trim (red) and 0.75 in safe-area (green) guides. Do not print.

## What to ask the print shop for
- 4 mm corrugated plastic (coroplast), printed **both sides**, UV-resistant inks, with an H-wire stake.
- Colors are RGB. Ask for a printed proof if the green (#1f5c4a) needs to match exactly.
