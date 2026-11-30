# Milestone 2 plan: Gallery

From SPEC.md, milestone 2: "Home with hanging strings, sorting, empty state, Details with swipe and delete plus undo, all local."

## Files

```
app/src/
  App.tsx                         Switch to a data router (createBrowserRouter) so Links can use view transitions
  services/gallery/
    sort.ts (+ test)              Newest, Oldest, Recently added, with the spec's tie-breakers
    layout.ts (+ test)            Group the sorted list into strings of 3; where each year starts
    neighbors.ts (+ test)         Previous and next photo in the current order, for swiping in Details
    deleteWithUndo.ts (+ test)    Delete at once, keep a copy for 5 s, restore on Undo, then call onFinal
  services/storage/repository.ts  snapshot(id) and restore(snapshot), used by Undo
  design-system/
    HangingString.tsx/.css        The thin string, twinkling lights, and a clothespin per photo
    CameraButton.tsx/.css         72 pt round button with a wand-star glyph, links to /add
    Toast.tsx/.css                "Polaroid deleted · Undo", 5 s, announced to VoiceOver
    ConfirmDialog.tsx/.css        Native <dialog> with a destructive button
    Button.tsx/.css               PrimaryButton, SecondaryButton (and a destructive style)
    SortMenu.tsx/.css             Button plus popover menu with three checkable options
  features/gallery/
    GalleryState.tsx              Session sort choice, the ordered list, delete with undo, and the toast
    Home.tsx/.css                 Top bar (title, Sort), strings, camera button, empty state
    GalleryView.tsx/.css          Horizontal scroller with snap and momentum, sway from scroll speed
    GalleryPhoto.tsx              One hanging photo; loads its thumbnail only when near the screen
  features/details/
    DetailsPage.tsx/.css          Large frame, date, caption, swatches, Delete, swipe, edge-swipe back
    useSwipe.ts                   Pointer-based horizontal swipe and left-edge back gesture
  hooks/useInView.ts              IntersectionObserver for lazy thumbnails
app/e2e/gallery.spec.ts           Flows in iPhone emulation
```

## How it works

- **Strings:** sorted photos fill strings top to bottom, 3 per string, left to right. A photo's height in its slot and its tilt (−4° to +4°) come from its stored `hangOffset`, so they're the same on every visit.
- **Size:** every frame is the same size, set by whichever is smaller: a third of the free height, or half the screen width. That gives two strings per screen on an iPhone.
- **Scrolling:** native horizontal scrolling keeps iOS momentum, and each string is a snap point. Scroll speed sets a shared sway (up to 2°), and photos settle back with the spring easing from theme.css when scrolling stops.
- **Lights:** small gold dots along each string pulse slowly, each with its own random 1.5–3 s timing.
- **Reduce Motion:** sway and twinkle are off, and the screen change is a cross-fade.
- **Thumbnails:** each photo reads its thumbnail from the phone only when it comes near the screen. Strings off screen skip rendering (`content-visibility: auto`).
- **Tap a photo:** a quick scale pulse, then the frame grows into Details through the View Transitions API (Safari 18+). Older versions just switch screens.
- **Sort:** Newest (default), Oldest, and Recently added. The choice lasts for the session, like filters will.
- **Details:** the full image (thumbnail first while it loads), the date as entered, the caption in the handwritten font, and color swatches with names and shares.
  - Swiping left or right moves through the current order. A swipe right that starts at the left edge goes back, as does the back button.
  - Arrow keys work too.
- **Delete:** a confirm dialog ("Delete this Polaroid? This can't be undone."), then the photo leaves the phone at once and Home shows "Polaroid deleted · Undo" for 5 seconds.
  - Undo puts it back exactly as it was.
  - After 5 seconds, the deletion is final. Milestone 6 removes the repo files at that point.
- **VoiceOver:** each photo is a link read as "Polaroid, July 14, 2024, summer vacay, colors: blue, pink". Hanging and tilt are hidden from it. A visually hidden heading starts each year so the rotor can jump by year.

## Checks

| Spec criterion | How it's checked |
|---|---|
| All Polaroids render at the same size and 88:107 | e2e: measure every frame on Home |
| Hanging heights and tilts stay the same across relaunches | Unit test on poses; e2e compares every transform before and after a reload |
| The empty state shows on a fresh install | e2e |
| Each sort option orders photos as the sorting table says, including year-only photos | Unit tests for all three options and tie-breakers; e2e switches sort and checks the first photo |
| Swiping moves through photos in the current sort order | e2e: swipe in Details and compare against the gallery order |
| Delete confirms, shows the Undo toast, and removes the photo after 5 s | Unit test with fake timers; e2e for Undo and for letting it expire |
| Reduce Motion: nothing sways or twinkles | e2e with reduced motion emulated: no running animations |
| axe and 200% text | e2e on Home and Details |
| 60 fps with 500 photos | Milestone 7 on a real iPhone. This milestone adds lazy thumbnails and off-screen skipping to prepare. |

## Spec gaps, with what I'll do

1. **Filter button and Settings gear:** they arrive with their features in milestones 3 and 6, so Home's top bar has only the title and Sort for now.
2. **Edit in Details:** the edit form is built in milestone 5, so Details has Delete only for now.
3. **Tapping a color swatch in Details:** this filters Home in milestone 3. For now the swatches show their names and shares but don't respond to taps.
4. **Largest text sizes:** the spec asks for one string per screen. When two strings would make frames narrower than about 6 rem, the gallery switches to one string per screen and that string scrolls vertically.
5. **"Can't be undone" plus an Undo toast:** the spec asks for both, so both are used as written.

## Result (Nov 29, 2026)

Built on the `milestone-2` branch. 112 unit tests and 41 end-to-end checks pass locally (iPhone 13 emulation in WebKit and Chromium). The offline check runs in Chromium only.

**Changes from the plan**
- Details listens for swipes through React event props instead of an effect, so a swipe works from the first frame.
- Details works out the next and previous photo from the one it just moved to. The address changes a frame before the screen during a view transition, so two quick key presses used to skip back one.
- The Sort button shows a sort icon and the current choice ("Newest"). VoiceOver reads "Sort by Newest".
- The top bar wraps onto two rows at large text sizes instead of breaking words. The gallery measures the bar and starts below it.
- The gallery remembers where it was scrolled for the session, so coming back from Details keeps her place.

**Still to check on a real iPhone**
- [ ] Scrolling has momentum, snaps to strings, and photos sway a little, then settle.
- [ ] Tapping a photo grows it into Details (Safari 18+), and the back swipe from the left edge works.
- [ ] Reduce Motion on: no twinkle or sway.
- [ ] Largest text size: one string per screen, with nothing cut off.
