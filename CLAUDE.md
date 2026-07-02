# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — serve the site locally at http://localhost:3000 (static file server, no build step)
- VS Code Live Server is configured on port 5501 as an alternative
- No build, lint, or test commands exist. `npm test` is a stub. Playwright is a devDependency but no tests or config are present.

## Deployment

Pushing to `main` triggers `.github/workflows/static.yml`, which uploads the **entire repository as-is** to GitHub Pages. There is no build step — whatever is committed is what ships.

## Architecture

This repo is the **pre-built static export of a Next.js portfolio site, without its source code**. The `_next/static/` chunks are compiled, minified artifacts — never edit them, and treat them as a black box. All customization happens in hand-maintained files layered on top:

1. **`index.html`** — hand-edited entry point. Owns the CSP meta tag, SEO/OG meta, font preloads, and references to custom assets. Custom assets are loaded with cache-busting query strings (e.g. `home-extras.js?v=20260530f`) — **bump the version string whenever you edit `home-extras.js` or `blue.css`**, or GitHub Pages visitors get stale caches.

2. **`assets/data/portfolio.json`** — single source of truth for all portfolio content (roles, experience timeline, stats, contact info, footer, socials). It is fetched at runtime by *both* the compiled React chunk and `home-extras.js` (exposed as `window.__portfolioJSON`). Content updates belong here, not in HTML/JS.

3. **`assets/js/home-extras.js`** — vanilla-JS IIFE (~1,100 lines) that enhances the React-rendered page: typewriter effect, floating badge, code card, tech-stack grid, work timeline, hobbies, footer, etc. It deliberately waits **900 ms after `load`** so React hydration finishes first, then `boot()` fetches `portfolio.json` and runs every `init*()` function via `bootInits()`. Each injector is written to be idempotent (removes previously injected nodes before re-adding). New visual features should follow this pattern: an `init*()` function registered in `bootInits()`, with fallback defaults if `portfolio.json` is missing, and `he-` prefixed CSS classes.

4. **`assets/css/skins/blue.css`** — custom skin/styling for both the base site and the `he-*` injected elements.

## Constraints

- The CSP in `index.html` only allows `connect-src 'self' https://api.emailjs.com` and specific font/frame sources — adding any external resource requires updating the CSP meta tag.
- `home-extras.js` targets DOM produced by the minified React app via structural selectors (e.g. `#home h1 span.block`, `.desktop-nav-element`). These selectors are coupled to the compiled chunks; verify them in the browser if injections stop appearing.
- Some `portfolio.json` strings contain embedded `<span className="block">` markup that the React app renders — preserve that convention when editing content.
