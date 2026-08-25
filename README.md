# OA-Tech

A living research archive — one maker's independent projects across
electrical, mechanical, and software engineering. A compact landing page
(hero + a grid of square project tiles) links out to individual project
pages; each project page keeps the original narrative-scroll feel (PCB
trace line, vias-as-bullets, idea-lineage hand-off to the next project).

## Running it

```
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
npm run preview  # serve the production build locally
```

## Site structure

Every page is a standalone `.html` file at the project root, sharing one
persistent nav bar and footer (injected at build/dev time — see "How it's
built" below):

| File | Page |
|---|---|
| `index.html` | Landing page — compact hero + the project grid + freelance CTA |
| `clearnote.html` | ClearNote — real 3D exploded board viewer |
| `gige.html` | Gig-E ↔ CAN FD — real 3D exploded board viewer |
| `circuithub.html` | The factory floor (CircuitHub production work) |
| `parrot.html` | Project Parrot |
| `earlier.html` | Earlier work archive |
| `about.html` | About |
| `freelance.html` | Freelance pitch + closing contact section |

## Content

- **Copy** — each page's `<section class="project">` (or `.about` /
  `.freelance`) holds the prose. Keep it first person and specific. The
  closing `.lineage` element is now a literal link to the next project
  page (`<a class="lineage">...<span class="lineage__next">NEXT · ... →
  </span></a>`) — update its `href`/label if you reorder the project chain.
- **Landing page grid** — `index.html`'s `.project-grid` holds one
  `.project-tile` per project (`.project-tile--featured` for a larger,
  two-column tile — currently ClearNote, since it has a real photo).
  `.project-tile__media` holds either a real `<img>` or the
  `.project-tile__media--empty` placeholder (a quiet textured surface, not
  a flat gray box). Title/eyebrow sit in `.project-tile__scrim`, always
  visible — never hover-only, since most visitors land on mobile.
- **Photos** — every `.media__ph` div is an image slot. Swap it for
  `<img src="..." alt="...">` inside the same `<figure class="media">`.
  Real photos live under `public/images/<project>/`.
- **Specs** — the `ul.vias` lists render bullets as PCB vias. Wrap part
  numbers / values in `<span class="mono">` so they read as documentation.
- **Scroll-animation placeholders** — a project page without a real 3D/scroll
  moment yet gets a `.viewer-placeholder` block (dashed border, on-brand,
  says what's coming) instead of an empty gap or a finished-looking fake.
- **3D models** — see `public/models/README.txt` for the STEP → GLB
  pipeline (`scripts/step-to-obj.py` + `obj2gltf`).

## How it's built

- **Vite** (vanilla JS, no framework), **Three.js** for the 3D board
  viewers, **GSAP ScrollTrigger** for all scroll-linked motion.
- **Shared nav/footer** — `src/partials/nav.html` and `src/partials/foot.html`
  are injected into every page at build/dev time by a small Vite
  `transformIndexHtml` plugin (`vite.config.js`) that replaces
  `<!--#include nav-->` / `<!--#include foot-->` marker comments. Edit the
  partials, not each page, to change the nav/footer everywhere at once.
  `src/js/nav.js` lights the current page's nav link (via `<body
  data-page="...">`) using the same lit-via-dot visual language as the
  trace line, instead of a generic underline.
- `src/js/trace.js` — the PCB trace, now scoped per project page instead of
  the whole site: routed with 45° bends through `.trace-point` anchors in
  that page's markup, with an accent "current" that follows the reader and
  via markers that light as it passes. No-ops cleanly on pages with no
  trace layer (the landing page).
- `src/js/viewer.js` — the pinned, scroll-scrubbed exploded board view.
  Config-driven (`data-model="./models/....glb"` on `.viewer-stage`) so
  each page can load its own model; a page can have more than one stage.
  Raw ECAD STEP exports (no enclosure, no part names) explode as two
  groups — `board` (stays put) and `components` (lifts off to reveal the
  bare board) — recolored into the site's own ink/mid palette since the
  conversion pipeline carries no material data. Falls back to a static
  render for `prefers-reduced-motion` and low-power devices, and to a
  styled placeholder without WebGL.
- **Palette** — five colors, one palette, two readings: day work (light)
  and night work (dark). Dark-mode surfaces are alpha blends of the same
  five colors, never new hues. Type roles are strict: Unbounded for
  display, Space Grotesk for prose, JetBrains Mono for documentation data
  only.

## Deploying to GitHub Pages

`vite.config.js` uses relative asset paths, so the `dist/` output works on a
project site with no extra config. Either publish `dist/` with a
`gh-pages`-style action, or use GitHub's "Deploy from a branch" pointed at a
committed build. `.github/workflows/deploy.yml` is currently manual-only
(`workflow_dispatch`) — the site is intentionally not auto-published yet.
