# Milestone 1 plan: Foundation

From SPEC.md, milestone 1: "Vite, React, and TypeScript setup; PWA manifest and icons; theme.css tokens; PolaroidFrame; the IndexedDB model; sample data; automatic deploys to GitHub Pages."

No code has been written yet. Plan approved Nov 29, 2026.

## Setup (done)

1. Node.js 26.13.1 and npm 11.20.0 installed with Homebrew.
2. GitHub Pages turned on for `polaroidfairy`, deploying from GitHub Actions with HTTPS enforced.
3. All spec gaps below are decided.

## Where the site will live

`polaroidfairy` is a project repo, and your portfolio's custom domain (www.stasi.page) belongs to a different repo. So the app will be served at:

**https://stasipapageorgiou.github.io/polaroidfairy/**

That means:
- Vite `base` is `/polaroidfairy/`, and the router, manifest `scope`, and `start_url` all use it too.
- In milestone 6, the Google OAuth "authorized JavaScript origin" is `https://stasipapageorgiou.github.io`, and the Worker's CORS allows that origin only.
- Deep links like `/polaroidfairy/p/abc` need the GitHub Pages SPA fallback: the build copies `index.html` to `404.html`. Once the app is installed, the service worker's `navigateFallback` handles those links.

## Files to create

```
.github/workflows/deploy.yml     Build app/ and deploy to Pages on every push to main (plus tests)
.gitignore
.nvmrc                           Pins the Node version for CI and local work
README.md                        Short: what this is, how to run it, link to SPEC.md

app/
  package.json, tsconfig*.json, vite.config.ts, vitest.config.ts, playwright.config.ts
  index.html                     theme-color #151826, apple-mobile-web-app meta tags, viewport-fit=cover
  public/
    icons/                       192, 512, maskable 512, apple-touch-icon 180 (generated from icon.svg)
    splash/                      apple-touch-startup-image PNGs for current iPhone sizes
    fonts/Caveat-*.woff2         Self-hosted, with OFL.txt beside it
  scripts/icon.svg               Source artwork: a small cream Polaroid with a gold star on navy
  src/
    main.tsx, App.tsx            Router (basename /polaroidfairy), routes / , /p/:id, /add, /done/:id as stubs
    design-system/
      theme.css                  Every token from the spec: colors, radii, 8 pt spacing scale, shadow,
                                 type scale in rem, frame proportions, motion springs, durations
      fonts.css                  @font-face for Caveat
      PolaroidFrame.tsx (+ .css) The one frame component, 88:107, exact border shares, 3 pt corners,
                                 shadow, faint paper texture, optional one-line caption, size by width only
      PolaroidFrame.test.tsx
    services/storage/
      model.ts                   Polaroid, ColorSwatch, ColorFamily (10), MetadataSource, SyncState types
      dates.ts                   sortDate(), formatEnteredDate() ("2024" / "July 2024" / "July 14, 2024"),
                                 validateDate() (1972 to current year, day needs month, real calendar)
      hang.ts                    hangOffset → height and tilt (−4° to +4°), pure and deterministic
      db.ts                      Dexie database: tables `polaroids` and `images`; see "IndexedDB model"
      repository.ts              add / get / list / update / delete helpers that set updatedAt and syncState
      *.test.ts                  Next to each file
    services/sample/
      generateSample.ts          30 seeded Polaroids, 2019–2026, varied colors, captions, some year-only
                                 and month-only dates; draws each image on a canvas
      generateSample.test.ts
    features/dev/
      DevMenu.tsx                "Load 30 sample Polaroids", "Clear all local data", record count
      ComponentsPage.tsx         /components: PolaroidFrame at normal size, at 200% text, reduced motion
    features/gallery/Home.tsx    Placeholder only: shows the loaded Polaroids in a plain list of
                                 PolaroidFrames so you can see the sample data on your iPhone.
                                 The real hanging gallery is milestone 2.
  e2e/
    foundation.spec.ts           Playwright, iPhone 13 emulation

worker/
  README.md                      Placeholder: "The Cloudflare Worker arrives in milestone 6."
```

Libraries: react, react-dom, react-router, dexie, vite, @vitejs/plugin-react, vite-plugin-pwa, @vite-pwa/assets-generator (icons and splash screens from one SVG), typescript, vitest, fake-indexeddb, @testing-library/react, @playwright/test, @axe-core/playwright.

## IndexedDB model

Two tables, so the gallery can list records without loading image bytes:

| Table | Key | Indexes | Holds |
|---|---|---|---|
| `polaroids` | `id` | `year`, `addedAt`, `updatedAt`, `syncState`, `*colorFamilies` (multi-entry) | Every field in the spec's data model plus `updatedAt` and `syncState` |
| `images` | `id` | none | `{ id, image: Blob, thumb: Blob }` |
| `settings` | `key` | none | Small values such as the auto-capture toggle (milestone 4) and the session token (milestone 6) |

`colorFamilies` is stored as an array (IndexedDB has no Set) and converted at the edge. `imageFile` and `thumbFile` hold the repo paths from the spec, even before the repo exists, so records already match what milestone 6 uploads. `syncState` never leaves the phone.

## Sample data

- 30 records with a fixed seed, so every load gives the same set.
- Years spread over 2019–2026. About a quarter year-only, a few month-and-year, the rest full dates.
- Captions in her style ("summer vacay", "Mom's birthday", "first snow"), a few with none.
- Each image is drawn on a canvas: a simple scene of soft gradients and shapes from a chosen palette, so colors vary across all 10 families. Full image 1200 × 1459 and thumbnail 400 × 486, JPEG 0.85.
- Until color extraction exists (milestone 3), `dominantColors` and `colorFamilies` come from the palette each image was drawn with. Milestone 3 re-runs real extraction over them.
- `metadataSource` is `manual`, and `syncState` is `synced` so no cloud icons show during milestones 2–5.

## How each piece will be checked

| Piece | Automated check | Check on your iPhone |
|---|---|---|
| Deploys | The workflow runs typecheck, unit tests, and build, then deploys; a red test blocks the deploy | The URL above loads after a push |
| Install | Playwright reads the manifest: name, `display: standalone`, theme and background `#151826`, icons present | Add to Home Screen: own icon, opens full screen, navy splash and status bar |
| Offline shell | Playwright loads once, goes offline, reloads, and the app still renders | Airplane mode, open from home screen, it opens |
| Tokens | A unit test parses theme.css and checks every spec token exists with the spec value; a lint rule flags hex colors outside theme.css | — |
| Contrast | A unit test computes contrast for each text pair in the spec (textPrimary and textSecondary on bg and bgRaised, textOnFrame on frame, bg on accent, error and success on bg) against 4.5:1 | — |
| PolaroidFrame | Unit test: rendered box is 88:107 within 0.5 px at several widths, image area is 89.8% of width and square, borders match the spec shares | Every sample photo looks the same size and shape |
| Text size | Playwright at 200% root font size: no clipped text on /components | Largest text size in iPhone Settings: /components still readable |
| Accessibility | axe scan of Home and /components with no violations | — |
| Data model | Unit tests (fake-indexeddb): save and read back, updatedAt changes on edit, colorFamilies multi-entry lookup, delete removes both the record and its images | — |
| Dates | Unit tests: sortDate for year-only and month-only, formatEnteredDate never invents a day, validateDate rejects 1971, next year, day without month, Feb 30, accepts Feb 29 2024 | — |
| Sample data | Unit test: 30 records, years 2019–2026, some year-only, all pass validateDate, same output every run | Dev menu → Load sample → 30 photos appear and are still there after closing and reopening the app |

## Spec gaps and decisions

1. **Does the scan already include the white frame? Decided (Nov 29): show the scan as is.** The saved image is the full 88:107 Polaroid, including the real border and her handwriting. PolaroidFrame shows that scan unchanged, with the spec's 3 pt corners and shadow. It draws its own cream frame (with the paper texture) only when there is no image yet, such as the empty clothespin or while a thumbnail loads. Home prints no typed caption over the scan, since her handwriting is already visible. VoiceOver still reads the caption. Sample images are therefore drawn as full Polaroids: a cream border, a square scene, and a handwriting-style caption in Caveat on the bottom border.
2. **Where does the dev menu live on the deployed site? Decided (Nov 29): behind `?dev`.** Adding `?dev` to the URL opens /dev and /components on the deployed site, so sample data can be loaded on the iPhone for milestones 2–5. Milestone 7 removes them from production builds.
3. **Colors on sample data before milestone 3? Decided (Nov 29): from the drawing palette**, as planned above. Milestone 3 replaces them with real extraction.
4. **Where colors are measured:** the spec says "the square image area only", which fits decision 1. I'll crop the image area by the frame proportions before extraction (milestone 3).

These will also be marked `// SPEC-GAP:` in the code and listed at the end of the milestone.

## Not in this milestone

The hanging gallery, sorting, Details, filters, camera, parsing, the Worker, and sign-in all come later. Home is a plain placeholder list for now.

## Result (Nov 29, 2026)

Built on the `milestone-1` branch, one commit per piece. 74 unit tests and 17 end-to-end checks pass locally (iPhone 13 emulation in WebKit and Chromium).

**Changes from the plan**
- The PolaroidFrame ratio and border checks moved from unit tests to the end-to-end tests, since jsdom has no layout. All 30 sample frames measure exactly 88:107, with the image area at 89.8% of the width.
- Images are stored in IndexedDB as bytes plus type, not as Blobs. Safari's engine refused Blobs in the test browser, which also happens in private browsing.
- The offline check runs only in Chromium, because Playwright's WebKit doesn't run service workers.

**SPEC-GAP notes in the code**
- `theme.css`: `--color-focus` (no focus-ring color in the spec; uses the accent) and `--color-text-on-accent` (navy on gold buttons).
- `PolaroidFrame.tsx`: scans are shown as is, and captions print only on drawn frames (decision 1).
- `devMode.ts`: dev pages open with `?dev` (decision 2), or five taps on the Home title inside the installed app.

**Still to check on a real iPhone** (after merging to `main` deploys it)
- [ ] Add to Home Screen: own icon, opens full screen, navy splash and status bar.
- [ ] In the installed app, tap the title five times, open the Dev menu, load the samples, close the app, and reopen it: all 30 are still there.
- [ ] Airplane mode: the installed app still opens.
- [ ] Largest text size in Settings: the components page stays readable.

Note: the installed home-screen app keeps its own storage, separate from Safari, and has no address bar for `?dev`. That's why five quick taps on the Home title also unlock dev mode. Sample data loaded in Safari won't show in the installed app, and the reverse is also true.
