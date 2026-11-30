# The Polaroid Fairy

A home-screen web app for scanning, labeling, and browsing Polaroids. It hangs them from sparkly strings.

- **Spec:** [SPEC.md](SPEC.md) is the source of truth. Milestone plans are in [docs/plans](docs/plans).
- **Live app:** https://stasipapageorgiou.github.io/polaroidfairy/ (deploys on every push to `main`)
- **Dev tools:** open any page with `?dev` to unlock the dev menu (sample data) and the components page. `?dev=off` hides them again. In the installed app, tap the title five times instead.

## Run it locally

```bash
cd app
npm install
npm run dev        # http://localhost:5173/polaroidfairy/
npm test           # unit tests (Vitest)
npm run e2e        # flows in iPhone emulation (Playwright); run `npm run build` first
```

## Layout

- `app/` is the web app (Vite, React, TypeScript). Logic with no React lives in `src/services`, design tokens and shared components in `src/design-system`, and screens in `src/features`.
- `worker/` is the Cloudflare Worker (milestone 6).

This public repo holds code only, never photos.
