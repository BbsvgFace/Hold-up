# Hold up on bhargavramch.com (Framer)

The case study also lives at **bhargavramch.com/bookmyshow-hold-up**, a page in the Portfolio 2.0 Framer project. This folder holds everything that page is built from, so it can be rebuilt or moved.

The page has three parts, top to bottom, between the site's Navigation Bar and footer:

1. **Title block**: native Framer layers (see below)
2. **Case study**: the `HoldUpCaseStudy` code component, built from `index.html` (v3)
3. The site footer

## Files

| File | What it is |
|---|---|
| `HoldUpCaseStudy.tsx` | The case study as one code component: the v3 page body, its CSS scoped to `.hu-in`, and its scripts (sticky-note board, prototype scaling and full screen, flow-chart pan and zoom, tabs) |
| `HoldUpPrototypeHTML.tsx` | The interactive prototype (the iframe `srcdoc` from `index.html`), imported by the component and set on the iframe after mount |
| `media/` | The images and videos embedded in `index.html`, one file per component property, plus `bookmyshow-logo.png` for the title pill |
| `../tools/build_framer.js` | Builds the two `.tsx` files and `media/` from `index.html` |

Both `.tsx` files are generated. Rebuild with:

```sh
node tools/build_framer.js
```

Then paste each file over the code file of the same name in Framer (Assets → Code). The Framer copies were checked to be byte-identical to this build.

## What the build changes from the standalone page

- The page's own nav and footer are left out; the site's Navigation Bar and footer take over. The footer's "not affiliated with BookMyShow" line is kept at the end of the last section.
- CSS is scoped to `.hu-in`. Width media queries become container queries (`@container hu`) on the component, and `vw` becomes `cqw`, so the layout follows the component width (and the Framer canvas breakpoints) rather than the browser window. The full-screen prototype keeps real viewport units.
- The scripts run inside `init(root, onCanvas)` with shimmed `document`, timers and observers, and everything is cleaned up on unmount. The nav script and the `--vw` helper are dropped; the component sets `--vw` to its own width.
- The prototype's full screen no longer pushes a browser history entry, so it doesn't interfere with Framer's router. Escape and the in-prototype exit still close it.
- The hero gets the v2 tagline, "Holding seats for friends who haven't paid yet", on a dark band that fades into the hero image.
- The details row (Product, Role, Scope, Context) is styled like the other case studies on the site: ruled top and bottom, column dividers, small grey uppercase labels, two by two on phones.

## Component properties

The base64 media in `index.html` would make the component several megabytes, so it is uploaded to Framer instead and passed in as properties. In the markup each one is a `%%key%%` placeholder.

| Property | File | Used for |
|---|---|---|
| `hero` | `media/hero.jpg` | Hero image |
| `v1` … `v5` | `media/v1.mp4` … `media/v5.mp4` | 06 Final screens videos |
| `v1Poster` … `v5Poster` | `media/v1Poster.jpg` … | Video posters |
| `pairConfirm`, `pairSeatmap` | `media/pairConfirm.jpg`, `media/pairSeatmap.jpg` | Mockup pair under the screens |
| `flowBest`, `flowWorst` | `media/flowBest.png`, `media/flowWorst.png` | 08 Flow charts |
| `endHome` | `media/endHome.jpg` | Closing image |

To set them up on a new page, insert the component (width `1fr`, height `auto`) and drop each file onto its property.

## Title block (native Framer layers)

Copied from the Re-routing Devotion page so the case studies match. It sits directly under the Navigation Bar on the page's black background.

- **Project Details** frame: vertical stack, width `1fr`, max width 1480, padding `67px 30px 0`, centred
  - **Date**: "November 2026", text style *P12 Medium* (Clash Display Medium, uppercase), white
  - **Title**: "Hold up", text style *Heading 2* (Clash Display Semibold, uppercase; 120px with -1.6px letter spacing and 90px line height on desktop, smaller on tablet and phone)
  - **BookMyShow pill**: horizontal stack, padding `6px 18px 6px 6px`, gap 10, radius 100, fill `rgba(255,255,255,0.1)`, border `1px solid rgba(255,255,255,0.18)`
    - **BookMyShow logo**: 32×32, radius 50%, image `media/bookmyshow-logo.png`
    - **Label**: "BookMyShow problem statement", Google Sans Flex 400, 16px, line height 1.3em, `rgba(255,255,255,0.92)`

## Breakpoints

Desktop 1200, Tablet 810 and Phone 390, as on the other case-study pages. The component handles its own responsiveness through container queries. The footer carries the same per-breakpoint overrides as the PhonePe page, and the Phone breakpoint uses the mobile variant of the menu overlay.
