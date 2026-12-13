# Property listing site

Marketing site for a for-sale-by-owner property: acreage in Logandale, Nevada, sold with water rights. The yard sign and the Facebook posts link here.

- `site/`: **the live listing site** (built from concept B Practical, mobile first). Plain HTML and CSS, no build step.

- `PLAN.md`: the marketing plan, covering pricing, MLS options, photos, hosting, domain, phone line and budget.
- `SLOP-AUDIT.md`: common AI-design tells and how the concepts avoid them.
- `concepts/`: three static HTML design concepts (A Editorial, B Practical, C Flyer), with screenshots in `concepts/screens/`.
- `archive/concepts-v1/`: first-draft concepts, kept for comparison.

Each concept is a single self-contained HTML file. Open it in a browser to view it.

## The listing site (`site/`)

**Filling in placeholders.** Every placeholder is wrapped in `<mark>…</mark>` and shows as yellow highlight. Replace the text and remove the `<mark>` tags. Search `site/index.html` for `LAUNCH:` to find the things to change before going live:
- delete the "Draft" banner and the `noindex` meta tag,
- phone number (`tel:+15555550100` appears twice) and email (`you@example.com`),
- contact form: sends to happyandysfarm@gmail.com through FormSubmit (free, no account). The first message triggers an activation email to that inbox; click the link once. FormSubmit shows a captcha to senders to block spam,
- photos go in `site/images/`, then swap each gray `div.photo` for an `<img>`,
- PDFs (water rights certificate, state abstract, parcel map, disclosure) can go in `site/docs/` and be linked from the Documents list.

**Hosting (GitHub Pages).** `.github/workflows/pages.yml` publishes `site/` on every push to `main`. One-time setup: repo Settings > Pages > Source: **GitHub Actions**. The free address is `https://sk9gs28dr6-cmyk.github.io/anderson/`.

**Custom domain.** After buying the domain:
1. Settings > Pages > Custom domain: enter it (e.g. `example-acres.com`), then tick "Enforce HTTPS".
2. At the registrar, add DNS records: for the bare domain, `A` records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; for `www`, a `CNAME` to `sk9gs28dr6-cmyk.github.io`.
3. Generate the sign's QR code only after the domain loads over HTTPS, so the printed code never has to change.
