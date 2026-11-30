# Hold up · group booking for BookMyShow

A product design case study by Bhargav Ram.

Hold up lets a group organiser pay for their own seats and hold the rest by paying only each seat's convenience fee, so friends pay just the ticket price from a link before the hold ends.

## Versions

| Version | File | URL path | Notes |
|---|---|---|---|
| v2 | `v2.html` | `/v2` | Original case-study writing with the current design, prototype, videos and mockups |
| **v3** (live) | `v3.html`, also served as `index.html` | `/` and `/v3` | The uploaded standalone site (Figtree design) with its own prototype built in; ticket swipe fix applied |
| v1 | `v1.html` | `/v1` | Research-heavy version: stakeholders, interviews, secondary research, competitors, metrics |

Each version also has its own branch: `v1` (the last commit where v1 was the live page), `v2` and `v3`.

## Shared files

- `prototype.html` – the interactive prototype (self-contained)
- `img/`, `shots/` – mockups, flow charts, screen videos and posters

Static site: no build step. Deploys on Vercel as-is.

## Portfolio (Framer)

The case study is also a page on bhargavramch.com (`/bookmyshow-hold-up`). `framer/` holds the Framer code components built from `index.html`, the media they use and how the page is put together; rebuild them with `node tools/build_framer.js`. See [`framer/README.md`](framer/README.md).

Design concept only, not affiliated with BookMyShow, Zomato, Swiggy or PVR INOX.
