# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Static personal portfolio site for Bruce Baldomero (brucebaldomero.com). Built on the Strata template by HTML5 UP (CCA 3.0), heavily customised with 600+ lines of additional CSS. No build step — files are served as-is via GitHub Pages.

**Stack:** HTML5 · CSS3 (custom properties) · Vanilla JS + jQuery 3.6 · Font Awesome 5.15 (local, `assets/css/fontawesome-all.min.css`) · DM Sans / DM Mono (Google Fonts) · Formspree (contact form)

## No Build Process

There are no npm packages, no bundler, no compilation step (the deploy workflow only stamps dates; see Automation). Open `index.html` directly in a browser to develop. The SASS files in `assets/sass/` are source references for the base template only — they are **not compiled on deploy**. `assets/css/main.css` is already the compiled output and is committed to git.

## Deployment

GitHub Pages serves from `main` branch root. `CNAME` sets the custom domain to `brucebaldomero.com`. Merging to `main` = live on the site within ~1 minute.

`404.html` is GitHub Pages' not-found page: it is served at any missing address, so every path in it is root-relative (`/assets/...`, `/images/...`).

**Always ask the user before merging anything to `main`.**

## Automation (`.github/`)

Everything that would otherwise go stale updates itself:

| What | How | When |
|---|---|---|
| Footer year, "3+ years" tile | Page JS (`.copyright-year`, `[data-years-since]`) | Every visit |
| Sitemap `lastmod`, JSON-LD `dateModified`, no-JS year/years fallbacks | `workflows/deploy.yml` runs `scripts/build.mjs` (dates from `git log`), then deploys | Every push to `main`, and the 1st of each month |
| ISKO / Mukha screenshots | `workflows/screenshots.yml` runs `scripts/screenshots.mjs`; opens a PR only if a site visibly changed (>1% of pixels) | 2nd of each month |
| Broken links, HTTPS certificates (apex + www, ISKO, Mukha) | `workflows/health.yml` runs `scripts/health.mjs`; opens an issue on problems, closes it when clear | Mondays |

- Pull requests run the same checks without deploying: `html-validate` (config `.github/html-validate.json`) and `build.mjs --check` (every local file a page uses must exist).
- Date stamping only deploys when **Settings → Pages → Source** is **GitHub Actions**; while it's "Deploy from a branch" the workflow just checks and the site deploys as before. Don't hand-edit dates the build stamps.
- The screenshot PR needs **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests**.
- Run any of them by hand from the Actions tab (Run workflow). Test scripts locally: `node .github/scripts/build.mjs --check`, `node .github/scripts/health.mjs` (certificate results are only real on GitHub's runners; a proxied sandbox re-signs TLS).

## CSS Architecture

Two CSS files load in order:

1. **`assets/css/main.css`** — Compiled base template. Do not edit directly. (One deliberate exception: its two unused Google Fonts `@import`s, Source Sans Pro and Roboto, were removed in January 2027 because they blocked rendering.) Contains breakpoint system, layout, and the dark/light theme toggle button.
2. **`assets/css/custom.css`** — All custom work goes here. Loads last so it overrides the base.

### Design Tokens (defined in `custom.css` `:root`)

```css
--accent: #4f9cf9;               /* Blue — primary highlight colour (light mode: #1a5fb4 for contrast) */
--accent-dim / --accent-border / --accent-hover
--card-bg / --card-border / --tag-bg / --tag-border / --divider
--text-soft: rgba(255,255,255,0.80);  /* secondary running text */
--muted: rgba(255,255,255,0.60);      /* meta: dates, labels, captions (≥4.5:1) */
--fs-label 13px · --fs-small 14px · --fs-body 16px · --fs-text 17px · --fs-lead 18px · --fs-h3 22px · --fs-h2 32px · --fs-display (home headline)
--surface                        /* soft fill for secondary items — use instead of 1px outlines */
--side-*                         /* sidebar surface/ink/active colours; light mode turns the sidebar light grey */
--ease: cubic-bezier(0.22,1,0.36,1); --t-press: 140ms; --t-hover: 180ms;
--link-color: var(--accent);     /* overrides the template's yellow #ffb300 (links + theme toggle) */
```

Use these tokens instead of opacity on text: faded text (opacity 0.45–0.6) was the main readability problem. Keep text at 13px or more and stick to the size tokens. Outlined boxes are reserved for case-study cards and the live check; secondary items use spacing or `--surface`. Tiny uppercase DM Mono labels are reserved for case labels and navigation; other sub-headings are sentence case. Hover styles sit inside `@media (hover: hover) and (pointer: fine)`; pressable elements get a small `scale()` on `:active`. Responsive overrides live in one block near the end of `custom.css`, after the base rules, so source order doesn't undo them.

Background is `#242424` (dark mode default, from `main.css`). Light mode overrides these variables via `body.light-mode { }`.

### Responsive Breakpoints (custom.css)

| Breakpoint | What changes |
|---|---|
| `max-width: 1280px` | Nav tabs shrink |
| `max-width: 1100px` | About/skills/contact collapse to single column |
| `max-width: 980px` | Desktop nav tabs hidden; burger menu button visible; sidebar becomes a top header |
| `max-width: 736px` | Compact header (avatar beside name); timeline stacks; projects go single column |
| `max-width: 480px` | Skills grid single column; further text scaling |

## HTML Structure (`index.html`)

Single page, five scroll sections (best work first):

```
#header          — Avatar, name, job title, desktop #nav-tabs (hidden <980px); background is the original curtain artwork recoloured blue (images/sidebar-dark.jpg / sidebar-light.jpg, made from images/bcg13.jpg with a gradient map)
#main
  #work          — Intro (.intro: headline, lead, View CV + Get in touch) → featured status board card (.case--feature) → "Also at work" one-liners (.also) → live QA check card (#run-checks)
  #about         — About (text + stat tiles: 25 → 2 alerts, 3+ years, 10+ clients; certifications)
  #skills        — Skills (4 groups, plain columns) + Experience timeline (dates column, hover fill) + Education
  #two           — Projects: 2 featured cards (ISKO, Mukha) + compact "Earlier projects" list (.work-list), all with poptrox lightbox
  #three         — Contact (2-col: quick links + Formspree form)
#burger-btn      — Hamburger button, fixed top-right, visible <980px only
#burger-menu     — Dropdown nav (5 links + theme toggle), opens from burger-btn
#footer          — Social icons + copyright
#theme-toggle    — Floating circular dark/light button, hidden on mobile
```

## Case study pages

- `status-board.html` — "Live service status board with Teams alerts". Same sidebar, stylesheets, `js` head script and scripts as `index.html`; its own small inline script (theme, reveal, nav, burger). The sidebar name is a `<p class="header-name">` so the case title can be the page's only `<h1>`.
- Linked from the lead card (`.case--feature`) in the Selected Work section of `index.html`.
- **Privacy rules for work case studies:** no employer name/domains or the board's real URL, no client/retailer names, no colleague names (say "the CIO"), no supplier brand names (describe by type), no webhook/IP/internal URLs, no repo links, no screenshots — use the HTML mock-ups labelled "Illustrative – names changed" with `.example.com` names.

## Inline JavaScript (bottom of `index.html`)

All JS logic lives in a single `<script>` block at the bottom of `index.html`:

- **No-JS safety** — an inline script in `<head>` adds `js` to `<html>`. Reveal animations and JS-only controls (theme toggle, burger, Run checks) only apply under `.js`, so the page is fully readable with JavaScript off. `<body>` ships with `dark-mode`; the script swaps it for the saved theme.
- **Theme toggle** — Reads/writes `localStorage('theme')`, applies `dark-mode`/`light-mode` class to `body`. Updates both the floating `#theme-toggle` button and the `#burger-theme-toggle` inside the burger menu simultaneously via `updateThemeUI()`.
- **Scroll reveal** — `IntersectionObserver` adds `.visible` to `.reveal` elements as they enter the viewport.
- **Nav active state** — Second `IntersectionObserver` tracks which section is in view and syncs `.active` class on both `.nav-tab` (desktop) and `.burger-nav-tab` (mobile) elements.
- **Burger menu** — Toggle `.open` on `#burger-btn` and `#burger-menu`; close on outside click or nav link click. `closeBurger()` is a named function (hoisted) so it's callable from the theme toggle handler above it.
- **Lightbox thumbnails** — poptrox removes the `href` from `#two .work-item a.image`, so on load they get `role="button"`, `tabindex="0"`, an aria-label and Enter/Space handling (keyboard users can open previews).
- **Footer year / years at work** — `.copyright-year` is set to the current year; `[data-years-since]` (the "3+ years" tile) shows whole years since that date. The HTML holds fallbacks for no-JS.
- **Burger menu** is `inert` while closed (keeps hidden links out of the tab order); Escape closes it.
- **Live QA checks** — `#run-checks` runs eight real checks against the page (one h1, alt text, link targets, noopener, labelled fields, overflow, body contrast, load time) and reports pass/fail per row. Keep the page passing them.
- **Smooth scroll** — Intercepts clicks on all nav tabs and scrolls to the target section (instant under reduced motion).

## Project media

- Sidebar avatar: `images/avatar.jpg` (320×320, ~28 KB). The full-size `images/2avatar_bruce.JPEG` is kept for JSON-LD and the share cards.
- Featured thumbnails: `images/iskostudio.jpg`, `images/mukhafaceyoga.jpg` (homepage screenshots, 1440×900 viewport at 2× saved as 2000×1250 JPEG q82, cookie banners declined); earlier projects use `images/thumbs/*.jpg`.
- Lightbox previews for the screen recordings are animated WebP in `images/previews/` (converted from the GIFs in `images/fulls/`, ~157 MB → ~20 MB). PHP and UI/UX still use their original GIFs because those were already small.
- To convert a new recording: `ffmpeg -i in.gif -vf "fps=8,scale='min(960,iw)':-2:flags=lanczos" -c:v libwebp -lossless 0 -q:v 50 -compression_level 6 -loop 0 -an out.webp`

## Mobile Navigation

The burger menu (`#burger-btn` + `#burger-menu`) replaces both the sidebar nav and the floating theme toggle on mobile:

- `#theme-toggle` is hidden via `display: none` inside the `max-width: 980px` media query in `custom.css`
- The theme toggle is duplicated as `#burger-theme-toggle` (a `<button>` inside `#burger-menu`)
- The burger menu dropdown is a compact card anchored top-right — not full-screen

## Git Workflow

- Feature branches are named `claude/<description>-<id>`
- All changes go to a feature branch first, then a PR is created and merged to `main`
- **Always ask the user for approval before merging a PR to `main`**
- Squash merge is the standard merge method

## Search and social sharing

- Each page's `<head>` has a title, description (keep under ~155 characters), canonical URL, Open Graph + X/Twitter tags with image size and alt text, and JSON-LD structured data (`Person` + `WebSite`/`ProfilePage` on the home page; `Person` + `Article` + `BreadcrumbList` on case studies). When a page's content changes, update its description; the JSON-LD `dateModified` is stamped by the deploy workflow.
- `robots.txt` allows everything except the image-source pages; `sitemap.xml` lists the home page and each case study (add new case studies here, with a `<lastmod>`; the deploy workflow keeps the dates current).
- Share images are 1200×630: `images/share-home.jpg` and `images/share-status-board.jpg`, rendered from `share-cards.html` (one `<section class="card">` per page, `noindex`). To regenerate:

```bash
node -e "
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 1400 } });
  await p.goto('file:///home/user/Portfolio/share-cards.html'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(800);
  await p.locator('#home').screenshot({ path: 'images/share-home.jpg', type: 'jpeg', quality: 88 });
  await p.locator('#status-board').screenshot({ path: 'images/share-status-board.jpg', type: 'jpeg', quality: 88 });
  await b.close();
})();
"
```

- Social sites cache previews. After changing an image, refresh it with LinkedIn Post Inspector (linkedin.com/post-inspector) or by sharing the URL with `?v=2` appended.

## Browser and app icons

- The icon is a white DM Sans "B" on a crop of the blue sidebar artwork (`images/sidebar-dark.jpg`).
- Files: `favicon.ico` (16/32/48) at the site root, `icons/icon-16.png` and `icon-32.png` (hand-tuned with a softened, darkened crop so the B stays readable in tabs), `icons/apple-touch-icon.png` (180, square), `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-512-maskable.png` (B inside the safe zone), listed in `site.webmanifest`.
- Both pages link them with root-relative paths (`/favicon.ico`, `/icons/...`, `/site.webmanifest`).
- `images/icon4.png` (the old chrome B) and `favicon_io/` are no longer linked.

## LinkedIn Banner

`linkedin-banner.html` + `linkedin-banner.png` are in the repo root. To regenerate the PNG after editing the HTML:

```bash
node -e "
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1584, height: 396 });
  await page.goto('file:///home/user/Portfolio/linkedin-banner.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready); // wait for DM Mono, or it renders in a fallback font
  await page.waitForTimeout(800);
  await page.screenshot({ path: '/home/user/Portfolio/linkedin-banner.png', clip: { x:0, y:0, width:1584, height:396 } });
  await browser.close();
})();
"
```

## Key People & Content

- **Owner:** Bruce Baldomero — Technical Operations & QA Specialist, London. Loves front-end and web design far more than back-end work; that's where his interest lies.
- **Side projects (describe accurately):** ISKO Studio is Bruce's own web design side business, launched 2026, with no paying clients yet. Mukha Face Yoga is his sister Mona's business; he built the site unpaid and still runs it. Never call either paid or client work.
- **Employer:** Adaro Optics
- **Clients:** Vision Express, David Clulow, Boots, Specsavers, independent optical practices across the UK
- **Key tools on site:** Playwright, SQL/T-SQL, Freshdesk, Confluence, Jira, Stripe, Smart Debit
- **Certifications:** Cisco CCNA (Intro to Networks + Routing & Switching)
- **Contact form:** Formspree backend (action URL in the form element)
