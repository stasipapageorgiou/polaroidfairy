# The Polaroid Fairy — Product & UX Spec

Nov 29, 2026 · @Stasi

## Overview

The Polaroid Fairy is a web app, installed to the iPhone home screen, for one person, a collector of instant photos. She uses it to scan her Polaroids, label each one with a date and description, and browse them in a gallery where they hang from sparkly strings. Hand this spec to Claude Code as the source of truth. When this spec and a guess disagree, follow the spec. When the spec is silent, follow Apple's Human Interface Guidelines for iOS look and feel and leave a `// SPEC-GAP:` comment.

**Primary user:** one adult collector. She has dozens to a few hundred Polaroids. Many carry handwriting on the bottom border, such as `07.14.2024 ~summer vacay~`. She is not technical and uses the app casually, often in dim rooms.

### Core jobs

1. Scan a physical Polaroid quickly, with the crop squared to the frame.
2. Have the date and caption read from the handwriting, with the option to fix them.
3. Browse the whole collection in a way that feels like a physical display.
4. Find photos by date and by the colors in them.

### Goals

- Scanning one Polaroid, from tapping the camera button to saving, takes under 20 seconds when the handwriting is legible.
- Every saved photo has at least a year, so filtering by date always works.
- Every photo displays at exactly the same size and shape.
- Nothing costs money to run, and nothing needs a paid Apple developer account.
- Only she can see her photos: she signs in with her Google account, and the photos live in a private repository.

**Non-goals for v1:** multiple users, sharing, importing from the photo library, editing the photo itself (filters, rotation beyond the crop), and an App Store release. It should still work in Chrome on Android, but v1 is tested on iPhone Safari only.

## Platform and tech stack

Build a progressive web app (PWA) that she adds to her iPhone home screen. It has three parts, all on free tiers:

1. **The app:** static files hosted on GitHub Pages from a public repo that holds code only, never photos.
2. **The Worker:** a Cloudflare Worker that checks her Google sign-in, reads and writes the photo repo for her, and runs the handwriting reader. Every secret lives here.
3. **The photo repo:** a private GitHub repo holding the images and their details. The app never talks to it directly.

The phone also keeps a local copy of everything, so the gallery opens instantly and works offline.

| Layer | Choice | Why |
|---|---|---|
| Language / UI | TypeScript, React, Vite | Well supported, and Claude Code builds it reliably |
| Installable app | vite-plugin-pwa (manifest plus service worker) | Home-screen icon, full-screen launch, offline app shell |
| Hosting | GitHub Pages, public repo | Free; the code is all that's public |
| Sign-in | Google Identity Services ("Sign in with Google") | She uses the Google account she already has |
| Backend | Cloudflare Worker (free plan) | Verifies sign-in, holds secrets, proxies GitHub and the AI call |
| Photo storage | Private GitHub repo via the GitHub REST API | Free, off-phone, and only reachable through the Worker |
| Local cache | IndexedDB through Dexie | Fast gallery, offline use, an upload queue |
| Camera | getUserMedia with the rear camera | Live viewfinder in Safari and home-screen apps |
| Edge detection and crop | OpenCV.js, loaded only when the camera opens | Finds the four corners and flattens the photo |
| Handwriting | A vision-capable AI model, called from the Worker | Browsers can't run Apple's handwriting reader; AI reads handwriting well |
| Colors | A small k-means in a Web Worker | Keeps the screen smooth while colors are pulled |
| Tests | Vitest for logic, Playwright with iPhone emulation for flows | Unit tests for parsing and colors, end-to-end tests for the main flows |

**Cost:** GitHub, Cloudflare, and Google sign-in are free at this scale. The AI handwriting call is the only part that may cost money, depending on the provider. It sits behind an on/off setting in the Worker, and the app works fully with it off.

**Assumptions:** she uses an iPhone on iOS 17 or later, and you have a GitHub account, a Cloudflare account, and a Google Cloud project for the sign-in client ID. No photo goes anywhere except her phone and her private repo, plus the bottom border strip sent for reading when that setting is on.

## Sign-in, storage, and sync

She signs in with Google once, and the app keeps her signed in for 30 days at a time. Only email addresses on the Worker's allow-list get in.

### Sign-in

1. The app shows "Continue with Google" (Google Identity Services). Google returns an ID token to the app.
2. The app sends that token to the Worker's `POST /session`.
3. The Worker verifies the token's signature against Google's public keys and checks that `aud` matches the app's client ID, `email_verified` is true, and the email is in the `ALLOWED_EMAILS` secret.
4. If all checks pass, the Worker returns its own signed session token (30 days). The app stores it in IndexedDB and sends it as `Authorization: Bearer` on every call. Use a bearer token, not a cookie, because Safari blocks cookies between the app's domain and the Worker's domain.
5. Any other account sees: "This Polaroid collection is private. Sign in with the account it was set up for." Nothing else is revealed.
6. When the session expires, the app asks her to sign in again and keeps her local photos and queue intact.

### Worker secrets and endpoints

- **Secrets:** `GOOGLE_CLIENT_ID`, `ALLOWED_EMAILS`, `SESSION_SIGNING_KEY`, `GITHUB_TOKEN` (fine-grained, limited to the photo repo, Contents read and write only), `GITHUB_REPO`, `AI_API_KEY`, and `HANDWRITING_ENABLED`.
- **CORS:** allow only the GitHub Pages origin.
- **Endpoints:** `POST /session`, `GET /polaroids` (the full metadata list), `GET /polaroids/:id/image` and `/thumb`, `PUT /polaroids/:id` (image, thumbnail, and metadata), `PATCH /polaroids/:id` (metadata only), `DELETE /polaroids/:id`, and `POST /read-handwriting`.
- Every endpoint except `/session` rejects a missing or expired session with 401.
- **Rate limit:** 60 writes per minute per session, to protect the GitHub token if something loops.

### Photo repo layout

- `photos/<id>.jpg`: the full cropped Polaroid.
- `thumbs/<id>.jpg`: the gallery thumbnail.
- `meta/<id>.json`: that photo's details, matching the data model.

Each photo gets its own metadata file, so two saves never fight over one shared file. The Worker lists everything with GitHub's Git Trees API in one call. A delete removes all three files in a single commit. Commit messages read like `Add 2024-07-14 summer vacay`.

### Local-first sync

- Every save goes to IndexedDB first, appears in the gallery right away, and joins an upload queue.
- The queue uploads when she's online and retries with backoff (5 s, 30 s, 2 min, then every 10 min).
- A small cloud icon on a Polaroid shows its state: uploading, or "Waiting for internet". A synced photo shows nothing.
- On launch, the app shows the local copy immediately, then fetches `GET /polaroids` and fills in anything missing, such as after a reinstall or on a new phone. Full images download only when opened in Details.
- If the same photo was edited in two places, the newest `updatedAt` wins.
- The app requests persistent storage (`navigator.storage.persist()`), but never depends on it. The repo is the real backup.

## Data model

One entity, `Polaroid`, holds everything. Year is the only required field the user fills in.

| Field | Type | Required | Notes |
|---|---|---|---|
| id | UUID | Yes | Generated |
| imageFile | String | Yes | Repo path `photos/<id>.jpg`: the cropped full-frame JPEG (about 250 KB), 1200 × 1459 px at quality 0.85 |
| thumbFile | String | Yes | Repo path `thumbs/<id>.jpg`: a 400 × 486 px thumbnail for the gallery |
| year | Int | Yes | 1972 through the current year |
| month | Int? | No | 1–12 |
| day | Int? | No | 1–31, allowed only when month is set, and checked against the real calendar |
| caption | String? | No | Trimmed, up to 80 characters |
| rawHandwriting | String? | No | Everything the OCR read, kept for re-parsing later |
| metadataSource | enum | Yes | `handwriting`, `edited`, or `manual` |
| dominantColors | [ColorSwatch] | Yes | 3–5 swatches, each with a hex value, a share of the image (0–1), and a family |
| colorFamilies | Set of ColorFamily | Yes | Derived from the swatches; used for filtering |
| addedAt | Date | Yes | Set when saved |
| hangOffset | Double | Yes | Random seed (0–1) for the hanging height and tilt, stored so the layout never reshuffles |

`ColorFamily` is an enum with 10 cases: red, orange, yellow, green, teal, blue, purple, pink, brown, and neutral (black, white, gray).

Two more fields support syncing: `updatedAt` (Date, set on every save or edit, used to settle conflicts) and `syncState` (`synced`, `pending`, or `failed`). `syncState` lives only on the phone and is never uploaded.

**Sort date:** a computed `sortDate` uses year, month (or 1), and day (or 1). A photo with only a year sorts to the start of that year. The Details screen shows only the parts that were entered, such as "2024" or "July 2024". It never shows an invented day.

**Storage:** on the phone, records and image blobs live in IndexedDB. In the private repo, each Polaroid is three files, as laid out in Sign-in, storage, and sync. Deleting a Polaroid removes it locally at once, and removes all three repo files in one commit once the Undo window has passed.

## Screens and flows

The app has four main screens: Home, Details, Add a Polaroid (three steps), and Done. A one-time Sign-in screen comes before them. Filters and settings live in sheets on Home. Use client-side routes (`/`, `/p/:id`, `/add`, `/done/:id`) so the browser and system back behave, and treat the add flow as a full-screen layer that returns to Home when closed.

Retake loops back inside the add flow; Done returns either to Home or to a fresh capture.

### Sign in (first launch only)

- A dark screen with one Polaroid hanging from a sparkly string, the title "The Polaroid Fairy", and one "Continue with Google" button using Google's official button style.
- Below it, in small text: "Your photos stay private to you."
- When the app is opened in Safari instead of from the home screen, show a short card: "For the best experience, tap Share, then Add to Home Screen." She can dismiss it, and it doesn't return for 30 days.
- After a successful sign-in, go straight to Home and start syncing.

### Settings sheet

A gear icon in Home's top bar opens a small sheet with the signed-in email, the sync status ("All 142 Polaroids backed up" or "3 waiting to upload"), a "Sync now" button, and "Sign out". Signing out asks first, then clears local data only after everything is uploaded; if uploads are waiting, it warns her that those photos would be lost.

### 1. Home: the hanging gallery

- **Layout:** a horizontal scroll of "strings" that drop from the top edge. Each string holds 3 Polaroids stacked vertically. Each photo hangs at a height and tilt (−4° to +4°) set by its `hangOffset`, so the layout looks hand-hung but stays the same on every visit.
- **Strings:** thin lines with small twinkling lights spaced along them. Twinkle with a slow, randomized opacity pulse (1.5–3 s). Each photo hangs from a tiny clothespin.
- **Scrolling:** horizontal paging with momentum. Photos sway gently (up to 2°) based on scroll velocity, then settle with a spring. Turn sway and twinkle off when Reduce Motion is on.
- **Top bar:** the app title, a Sort menu (Newest, Oldest, Recently added; Newest is the default and sorts by `sortDate`), and a Filter button. The Filter button shows a count badge when filters are active.
- **Active filters:** removable chips under the top bar, plus a "Clear all" chip.
- **Bottom:** a 72 pt round camera button with a star or wand glyph, centered above the home indicator.
- **Tap a photo:** it lifts slightly, then grows into Details with a shared-element transition (the View Transitions API).
- **Empty state:** one bare string with an empty clothespin, the line "Your Polaroids will hang here", and the camera button pulsing once.
- **No results:** "No Polaroids match these filters" with a "Clear filters" button.

### Filter sheet

- A bottom sheet that opens to half height and can be dragged to full height.
- **Date section:** a year chip row (only years that exist in the collection, newest first, multi-select). A "Narrow by month" option appears when exactly one year is selected.
- **Colors section:** 10 round swatches for the color families, with names under them. Selecting several shows photos that contain any of them.
- The main button reads "Show N Polaroids" and updates live. N = 0 disables it and shows "No matches".
- Filters combine as date AND color. They persist for the session and reset on app relaunch.

### 2. Details

- The Polaroid displays large and straight (no tilt), at full width minus 24 pt margins.
- Below it: the date as entered ("July 14, 2024" or "2024"), the caption in the handwritten font, and the dominant colors as swatches with their shares.
- Tapping a color swatch goes back to Home filtered by that color.
- Edit opens the same form as the add flow's details step. Delete asks for confirmation ("Delete this Polaroid? This can't be undone.") with a destructive button.
- Swipe left and right to move to the neighboring photo in the current sort and filter order.
- A back button and a swipe-right from the left edge both go back. Home-screen web apps have no browser back button, so the app builds this gesture itself.

### 3. Add a Polaroid

**Step 1, Capture.** A full-screen camera with a Polaroid-shaped guide (ratio 88:107). An Auto-capture toggle sits at the top; it defaults to on and remembers the last choice. A status line reads "Looking for your Polaroid…", then "Hold steady…", then "Got it!". A manual shutter is always available. A Close button exits the flow. Section 5 has the capture rules.

**Step 2, Confirm crop.** The still photo shows with the detected outline and four draggable corner handles (44 pt hit area, magnifier loupe while dragging). The question reads "Do the corners line up with your Polaroid's edges?" with "Retake" (secondary) and "Looks good" (primary). Dragging any corner makes the outline update live.

**Step 3, Add details.** The flattened Polaroid sits at the top. Below it:

- Fields for Year (required), Month, Day (optional pickers), and Caption (optional text).
- When the handwriting was read, the filled fields carry a small "Read from your handwriting" tag. The tag disappears once a field is edited.
- When nothing was read, fields are empty and Year shows the hint "Needed so you can filter by date".
- "Save to gallery" is disabled until Year is valid. If Year is left empty after the field was focused, show the inline error "Add a year to save".

### 4. Done

The new Polaroid swings onto a string (spring animation, a short sparkle trail). The message reads "Hung up!" followed by the date and caption. Two buttons: "View in gallery" scrolls Home to the new photo and highlights it; "Add another" returns to Capture.

## Capture, crop, and handwriting reading

Each scan runs in this order: detect corners, capture, flatten, read handwriting, extract colors. Everything but the handwriting step runs on the phone. The add flow never waits on the network for more than 6 seconds.

### Corner detection and auto-capture

- Open the rear camera with getUserMedia (`facingMode: environment`, ideal 3840 × 2160). Load OpenCV.js the first time the camera opens, with "Getting the camera ready…" while it loads, and cache it for offline use.
- In a Web Worker, about 8 times a second: downscale the frame to 640 px wide, convert to grayscale, blur, find edges (Canny), find contours, and keep the largest 4-cornered shape that covers at least 30% of the frame with an aspect ratio of 0.75–0.90.
- Draw the detected outline over the preview, smoothed across frames so it doesn't jitter.
- Auto-capture fires when the outline has stayed within 2% of its position for 0.8 s and the frame is sharp enough (variance of the Laplacian above a tuned threshold). Show a short progress ring on the shutter during the hold.
- **Feedback:** "Move closer" when the outline is too small, and "Too dark, try more light" when the frame is dim. Show a flashlight button only when the camera reports torch support.
- If no outline is found within 8 s, show "Having trouble? Tap the shutter and adjust the corners yourself."
- **Manual shutter:** grab the current frame at full video resolution and use the last detected outline. If there is none, place default corners inset 10%.

### Flattening

- Map the four confirmed corners to a straight rectangle with OpenCV's perspective transform, at exactly 1200 × 1459 px (88:107). Small distortions get absorbed here; never letterbox.
- Save as JPEG at quality 0.85, plus the 400 × 486 px thumbnail.

### Reading the handwriting

- Crop the bottom border only, roughly the lowest 21% of the flattened frame, and send it to the Worker's `POST /read-handwriting` as a small JPEG. The rest of the photo is never sent.
- The Worker asks the AI model to transcribe the handwriting exactly as written and return JSON `{"text": "...", "legible": true|false}`. It must not guess at illegible writing or describe the photo.
- The app then parses that text with its own rules, so the logic is the same every time and can be unit tested. Match these patterns in order and use the first match:
  1. MM.DD.YYYY, MM/DD/YYYY, or MM-DD-YYYY (also 2-digit years: 07.14.24 means 2024)
  2. Month name with day and year: "July 14 2024", "Jul 14, 2024"
  3. Month name with year: "July 2024"
  4. Season with year: "Summer 2024" fills only the year
  5. A short year: '23 or ’23 means 2023
  6. A bare 4-digit year from 1972 through the current year
- Reject impossible dates, such as 02.31. When the order is ambiguous (03.04.2024), assume US month-first.
- **Caption:** whatever text remains after removing the date. Strip decorative characters at both ends (~ - * • ♥ and quotes), collapse spaces, and keep her capitalization. In the example, `~summer vacay~` becomes "summer vacay".
- If `legible` is false, the request fails, times out after 6 s, the phone is offline, or the setting is off, the fields start empty. Saving is never blocked.

## Color extraction, sorting, and filtering

Colors are pulled once at save time, from the square image area only (the white frame is excluded), and stored on the record.

### Extracting colors

1. Downscale the image area to 64 × 64.
2. Convert pixels to the OKLab color space and run k-means with k = 6 for 10 iterations, using a fixed seed so results repeat.
3. Drop clusters under 4% of the pixels. Keep the top 3–5 by share as `dominantColors`.
4. Map each swatch to a ColorFamily by hue and chroma. Chroma under 0.04 means neutral. Dark orange or red (lightness under 0.5) means brown.
5. `colorFamilies` = the families of swatches that cover at least 8% of the image. This keeps a tiny red sign from tagging a photo as red.

### Sorting

| Option | Order | Tie-breaker |
|---|---|---|
| Newest (default) | sortDate descending | addedAt descending |
| Oldest | sortDate ascending | addedAt ascending |
| Recently added | addedAt descending | none |

### Filtering

- **Date:** a photo matches if its year is in the selected years. If a month range is set, photos with no month are excluded and labeled in the sheet as "Photos without a month are hidden".
- **Color:** a photo matches if any of its `colorFamilies` is selected.
- **Combined:** date AND color. An empty section means no filter for that section.
- Filtering runs in memory on the loaded records and must update the count in under 100 ms for 1,000 photos.

## UX standards

These rules apply on every screen and count as part of done for every milestone. The baseline is Apple's Human Interface Guidelines and WCAG 2.2 AA.

### Accessibility

- **Touch targets:** at least 44 × 44 pt, including corner handles, swatches, and chips.
- **Contrast:** text at least 4.5:1 against its background; large text and icons at least 3:1. Check against the dark background, not just the Polaroid frame.
- **Text size:** all text follows her iPhone text size setting (use the iOS system body font and rem units) and stays usable at 200% zoom. At the largest sizes, the form stacks vertically and the gallery switches to a single string per screen. The handwritten caption font scales too.
- **VoiceOver:** each gallery photo reads as "Polaroid, July 14, 2024, summer vacay, colors: blue, pink". Hanging and tilting are decorative and not announced. Each year in the gallery starts with a visually hidden heading, so the rotor can jump by year. Corner handles are labeled sliders ("Top left corner") that move 2 px per swipe up or down. On the camera screen, every status change is announced.
- **Reduce Motion** (`prefers-reduced-motion`): turn off sway, twinkle, the swing-in on Done, and the sparkle trail. Use cross-fades instead.
- **Color is never the only signal:** swatches carry names, and selected chips show a checkmark.
- **Color filter names:** shown under every swatch, so the filter works for color-blind users.

### Interaction and feedback

- Every tap gets a visible response within 100 ms.
- **Feedback instead of haptics:** iOS web apps can't vibrate, so every key moment gets a visual cue: a quick scale pulse on photo tap and chip toggle, a shutter flash on capture, a checkmark on save, and a gentle shake on validation errors.
- **Destructive actions** (Delete, discarding a scan) always confirm. Closing the add flow after capture asks "Discard this scan?"
- **No dead ends:** every screen has a visible way back or out.
- **Undo:** after a delete, show a 5-second "Polaroid deleted · Undo" toast before removing the files.

### Every screen has these states

| State | Handling |
|---|---|
| Loading | Gallery shows thumbnails as they load; never a blank screen longer than 300 ms |
| Empty | Home empty state with the camera prompt (see Screens and flows) |
| No results | "No Polaroids match these filters" plus Clear filters |
| Error | Plain-language message with a next step, such as "Couldn't save. Check your storage and try again." |
| Permission denied | Camera screen explains why the camera is needed and how to turn camera access back on in iPhone Settings |

**Offline:** everything works except signing in and reading handwriting. A small "Offline · saving to this phone" banner shows at the top until she's back online.

### Motion

- Springs, not linear easing: response 0.4–0.5, damping 0.7–0.8.
- Screen transitions take 250–350 ms.
- Ambient motion (twinkle, sway) must stay subtle and never draw the eye away from photos.

### Writing

- Warm and short. Second person, sentence case, no jargon ("crop" yes, "perspective correction" no).
- Buttons start with a verb: "Save to gallery", "Add another".
- Errors say what happened and what to do next. No exclamation marks in errors.

### Privacy and performance

- Before Safari's first camera prompt, show a one-line explainer: "The Polaroid Fairy uses your camera to scan Polaroids. Photos are saved only to this phone and your private backup."
- No analytics or tracking. The app talks only to Google sign-in and its own Worker.
- Gallery scrolls at 60 fps (120 on ProMotion) with 500 photos. Thumbnails load lazily and full images only on Details.
- From "Looks good" to the details step: under 1.5 s on an iPhone 13. While the handwriting is being read, the fields shimmer softly with "Reading your handwriting…", and she can start typing at any time.

## Visual design system

The look is a dim, cozy room lit by fairy lights. The photos are the brightest things on screen. Define every value below as a token in one `theme.css` file as CSS custom properties; no hard-coded colors or sizes in components. Set the page's theme color to the background so the status bar blends in.

### Polaroid frame

Every Polaroid renders from one `PolaroidFrame` component, with proportions taken from a real large-format Polaroid (88 × 107 mm).

| Part | Size | Share of frame width |
|---|---|---|
| Image area | 79 × 79 mm square | 89.8% |
| Side borders | 4.5 mm each | 5.1% each |
| Top border | 6 mm | 6.8% |
| Bottom border | 22 mm | 25% |

The frame is cream (#F4F1EA) with a soft shadow (y 6, blur 16, black at 35%) and a very faint paper texture. Captions on Home print in the bottom border in the handwritten font, truncated to one line.

### Color tokens

| Token | Light-on-dark value | Use |
|---|---|---|
| bg | #151826 deep navy | App background |
| bgRaised | #1E2234 | Sheets, fields |
| frame | #F4F1EA cream | Polaroid frame |
| textPrimary | #F5F2EB | Body text on the background |
| textSecondary | #A9AEC2 | Hints, metadata |
| textOnFrame | #2B2B2B | Captions on the frame |
| accent | #F3C969 warm gold | Primary buttons, selected chips, string lights |
| string | #D9D4C7 at 70% | Hanging strings |
| error | #FF8A80 | Validation errors |
| success | #9BE3B0 | Saved confirmations |

The app always uses this dark palette, including in Light Mode, because the fairy-light gallery depends on it. Check all text pairs against the contrast rules in UX standards.

### Type

- **UI text:** the system font stack (`-apple-system, system-ui, sans-serif`), which is SF Pro on iPhone, sized in rem from a base that follows her text size setting.
- **Handwritten captions:** a self-hosted, open-license script font such as Caveat (SIL Open Font License), also sized in rem.
- Never set the handwritten font below 15 px or use it for buttons, labels, or errors.

### Spacing and shape

- An 8 pt grid; screen margins 24 pt.
- **Corner radius:** 16 pt for sheets and cards, 12 pt for fields and buttons, 999 (fully round) for chips and the camera button. The Polaroid frame has 3 pt corners.

### Components

PolaroidFrame, HangingString, GalleryView, FilterSheet, FilterChip, ColorSwatchButton, PrimaryButton, SecondaryButton, CameraView, CornerHandle, DateFields, HandwritingTag, Toast. Each component appears on a dev-only `/components` page, shown at normal size, at 200% text size, and with reduced motion on.

## Acceptance criteria

A feature is done only when every box under it passes on a real iPhone, along with the UX standards above.

### Install, sign-in, and sync

- [ ] Added to the home screen, the app opens full screen with its own icon and splash color.
- [ ] Her Google account signs in; any other Google account sees the private message and no photos.
- [ ] Every Worker endpoint except `/session` returns 401 without a valid session.
- [ ] The GitHub token never appears in the app's code, storage, or network traffic.
- [ ] With airplane mode on, she can scan and save a Polaroid; it uploads by itself once she's back online.
- [ ] After clearing the app's data and signing in again, the whole collection comes back from the repo.
- [ ] Each save creates exactly three files in the private repo, and a delete removes all three.

### Capture and crop

- [ ] With auto-capture on, holding a Polaroid steady on a table captures it within 2 s, without tapping.
- [ ] With auto-capture off, nothing captures until the shutter is tapped.
- [ ] The toggle setting survives an app relaunch.
- [ ] Each corner handle can be dragged, and the outline updates while dragging.
- [ ] "Retake" returns to a live camera with no leftover image.
- [ ] A Polaroid shot at a 30° angle comes out flattened, with straight edges and no letterboxing.

### Handwriting

- [ ] The example Polaroid (`07.14.2024 ~summer vacay~`) fills Year 2024, Month July, Day 14, and Caption "summer vacay".
- [ ] Unit tests cover every date pattern in the parsing list, impossible dates, 2-digit years, and captions with no date.
- [ ] A Polaroid with a blank border opens the form empty, with no tag, and does not crash.
- [ ] Editing an auto-filled field removes its "Read from your handwriting" tag and sets `metadataSource` to `edited`.

### Validation

- [ ] "Save to gallery" stays disabled until a valid year is entered.
- [ ] A year before 1972 or after the current year shows an inline error.
- [ ] Day can't be set without Month, and Feb 30 can't be saved.

### Gallery

- [ ] All Polaroids render at the same size and 88:107 ratio.
- [ ] Hanging heights and tilts stay the same across relaunches.
- [ ] Scrolling 500 photos holds 60 fps in Safari Web Inspector's timeline, on a real iPhone.
- [ ] The empty state shows on a fresh install.

### Sort and filter

- [ ] Each sort option orders photos as the sorting table says, including year-only photos.
- [ ] Selecting 2024 + Blue shows only 2024 photos with blue in them, and the count on the button matches.
- [ ] Removing a chip on Home updates the gallery right away.
- [ ] Tapping a color on Details opens Home filtered by that color.

### Details and delete

- [ ] Swiping moves through photos in the current sort and filter order.
- [ ] Delete confirms, shows the Undo toast, and removes its three repo files after 5 s.

### Accessibility

- [ ] The full add flow can be completed with VoiceOver alone.
- [ ] At the largest iPhone text size and at 200% zoom, no text is cut off and no buttons overlap.
- [ ] With Reduce Motion on, nothing sways, twinkles, or swings.
- [ ] An axe accessibility scan of every screen shows no violations, and manual checks find no contrast or touch-target problems.

## Build plan for Claude Code

Build in seven milestones, each deployed and checked on a real iPhone before the next starts. Export this doc as Markdown, save it as SPEC.md at the root of the public repo, and start each session with "Read SPEC.md, then build milestone N."

### Working rules for Claude Code

- Plan before coding: list the files you'll create or change, and how each milestone's acceptance criteria will be checked.
- One public repo with two folders: `app/` (`src/features/gallery`, `capture`, `details`, `auth`; `src/services` for storage, sync, parsing, colors, and OpenCV; `src/design-system`) and `worker/` (the Cloudflare Worker). Tests sit next to the code they cover.
- Keep parsing, color extraction, sync, and corner detection in plain TypeScript with no React, so they can be unit tested.
- Never commit a secret. Worker secrets are set with `wrangler secret put`. The app only contains public values: the Google client ID and the Worker's URL.
- Deploy the app to GitHub Pages with a GitHub Actions workflow on every push to main. The camera only works over HTTPS, so test camera milestones on the deployed site.
- Add sample data: 30 generated Polaroids across 2019–2026 with varied colors, captions, and some year-only dates, loadable from a dev menu, so the gallery can be built before the camera or Worker exist.
- When something in this spec is unclear, ask instead of guessing, or mark it `// SPEC-GAP:` and list it at the end of the milestone.

### One-time setup (you, guided by Claude Code)

1. Create the public app repo and the private photo repo on GitHub.
2. Create a fine-grained GitHub token limited to the photo repo, with Contents read and write, and set a calendar reminder for its expiry date.
3. In Google Cloud, create an OAuth client ID of type Web application, with the GitHub Pages URL as an authorized JavaScript origin.
4. Create a free Cloudflare account and install Wrangler.
5. Optional: get an API key from a vision-capable AI provider for handwriting reading.

### Milestones

1. **Foundation:** Vite, React, and TypeScript setup; PWA manifest and icons; theme.css tokens; PolaroidFrame; the IndexedDB model; sample data; automatic deploys to GitHub Pages.
2. **Gallery:** Home with hanging strings, sorting, empty state, Details with swipe and delete plus undo, all local.
3. **Filters:** the filter sheet, chips on Home, color extraction on the sample data, tap-a-swatch filtering.
4. **Capture and crop:** camera permission, OpenCV.js corner detection, auto-capture toggle, manual shutter, corner handles, flattening.
5. **Details and save:** the date and caption parser with unit tests, the details form with validation, the Done screen. Use a dev-only text box in place of handwriting reading for now.
6. **Worker and sync:** Google sign-in, the Worker's session and endpoints, saving to the private repo, the offline upload queue, restore after reinstall, Settings, then handwriting reading behind its on/off setting.
7. **Polish:** motion, reduced motion, VoiceOver pass, text size pass, offline banner, performance check with 500 photos, install prompt.

**Out of scope for v1:** more than one user, sharing, albums or tags, importing from Photos, iPad and desktop layouts, editing the photo itself, and an App Store release.

## Open questions

- Which AI provider should read the handwriting, and is a small usage cost acceptable, or should it stay off?
- Should Home also offer a plain grid view for quickly scanning a large collection?
- Should she be able to re-run the handwriting reader on an existing photo from Details?
