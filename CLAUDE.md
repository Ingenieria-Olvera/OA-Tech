# OA-Tech — website build brief

This file is the design and engineering brief for building the OA-Tech site.
Read it in full before writing any code. It encodes real decisions, not
suggestions — follow it exactly unless something is technically impossible,
in which case flag the conflict before improvising a substitute.

---

## CURRENT STATUS / HANDOFF (as of 2026-08-24, end of session)

Read this section first — it's what's actually true right now, some of
which supersedes the original brief below (see the Amendment further down
for the specific rule overrides). Nothing in this session has been
committed to git or deployed — everything described here is local,
uncommitted work (`git status` shows it all as modified/untracked). The
owner said "what you have is valid" — treat this section as ground truth,
not a draft to second-guess.

### What exists right now

The site was rebuilt mid-session from a single continuous-scroll page into
a **multi-page site**: a compact landing page + a grid of square project
tiles, each linking to its own page, all sharing a persistent nav bar.
This was an explicit, deliberate pivot the owner requested — not drift —
after seeing https://jacobschwartz.framer.ai/ as a reference and asking
for research on portfolio/landing-page UX before building (see "Design
research" below for what that research found and how it shaped decisions).

**Pages** (all in the project root, all real files, all verified to build
and serve correctly):
- `index.html` — landing page: compact hero (headline + 1 short paragraph +
  trimmed resume block + one scroll cue) + `.project-grid` of 5 square
  `.project-tile`s (ClearNote is `.project-tile--featured`, spans 2
  columns, has a real photo; the other 4 use the quiet textured
  `.project-tile__media--empty` placeholder) + a `.freelance` CTA section.
- `clearnote.html` — real 3D exploded board viewer (see below), real photo,
  firmware `.viewer-placeholder` slot, `.lineage` link → circuithub.html.
- `gige.html` — real 3D exploded board viewer, parsing-layer
  `.viewer-placeholder` slot, `.lineage` link → parrot.html.
- `circuithub.html`, `parrot.html`, `earlier.html`, `about.html`,
  `freelance.html` — built by parallel background agents against a strict
  page-shell contract (I wrote clearnote.html/gige.html by hand first as
  the reference pattern, then briefed 5 agents with exact copy/structure
  per page); I read all 5 files afterward against the original source copy
  before trusting them — no rewrites, nothing dropped, correct linking.
  `freelance.html` also carries the old single-page site's closing
  `.outro` section (the "archive is live" contact moment) since it's now
  the natural final page in the chain.
- Lineage chain (each page's closing link, preserved from the original
  single-page narrative order): ClearNote → CircuitHub → Gig-E → Parrot →
  Earlier → About → Freelance.

**Shared infrastructure:**
- `src/partials/nav.html` + `src/partials/foot.html` — the persistent nav
  and footer markup, written once. Injected into every page's
  `<!--#include nav-->` / `<!--#include foot-->` marker comments by a
  small custom Vite plugin (`transformIndexHtml` hook) in `vite.config.js`
  — works at both `npm run dev` and `npm run build` time. **Edit the
  partials, not each page**, to change nav/footer site-wide.
- `src/js/nav.js` — lights the current page's nav link via
  `<body data-page="...">` matched against each nav link's `data-nav`
  attribute; styled as a lit via-dot (`::before` circle), not a generic
  underline, to stay consistent with the trace-line visual language.
- `vite.config.js` — multi-page build: `build.rollupOptions.input` lists
  all 8 HTML entry points by name (see the `pages` array at the top of the
  file — add a new page there if you add one).
- `src/js/trace.js` — now scoped **per page** instead of the whole site
  (each project page still gets its own PCB trace + via markers down its
  own content); cleanly no-ops on pages with no `.trace-layer` (i.e. the
  grid landing page has no trace at all — a grid doesn't have anything to
  thread a line through). The featured-fork rhythm-break (the one
  deliberate branch off the trace) now triggers on `.project--featured`
  generically, not a hardcoded `#clearnote` id, so both ClearNote and
  Gig-E get it.
- `src/js/viewer.js` — generalized from a ClearNote-only hardcoded module
  into a config-driven one: `initViewer({ modelUrl, ... })`, model URL
  comes from `data-model="./models/....glb"` on each `.viewer-stage`
  element. `main.js` now wires up *every* `.viewer-stage` on a page (not
  just one hardcoded id), each lazy-loaded independently via
  `IntersectionObserver`.

### The 3D pipeline (this is real, working, and non-obvious — read before touching it)

The owner supplied real CAD: `public/models/ClearNote.step` and
`public/models/GiGE.step`. These are **raw ECAD STEP exports** (KiCad/
Altium → STEP) of the *populated board only* — no enclosure, no battery,
no case (ClearNote's case genuinely doesn't exist yet per the project copy
itself). Each file is hundreds of unnamed flat solids (795 for ClearNote,
1,431 for Gig-E) — every resistor/cap/connector/the board substrate itself
is its own body named e.g. `ClearNote001`, with zero semantic labels.

Conversion pipeline (documented in detail in `public/models/README.txt`):
1. `scripts/inspect-step.py` — a FreeCAD macro (run via
   `freecadcmd.exe`, installed at `C:\Program Files\FreeCAD 1.0\bin\`) that
   lists candidate board-substrate vs. component solids by footprint/volume
   — useful if you ever need to identify a specific part by size/position.
2. `scripts/step-to-obj.py` — the actual conversion macro. Classifies every
   solid into exactly two groups (`board` = the largest/flattest/thinnest
   solids; `components` = everything else), tessellates each, writes one
   OBJ with two `o` groups, remapping CAD's Z-up axes to glTF's Y-up.
3. `npx obj2gltf -i <obj> -o public/models/<name>.glb --binary` (obj2gltf
   is already a devDependency) converts that OBJ to the final GLB.
4. `viewer.js`'s `buildFromGLB()` special-cases these two group names:
   `board` gets zero explode offset (stays put), `components` gets a
   fixed upward explode (lifts off to reveal the bare board) — this is a
   **deliberate design substitution** for the brief's original "case
   explodes into panel/board/battery/back" concept, because that literal
   concept doesn't exist in what's actually modeled. I flagged this to the
   owner before building it this way; they confirmed "just put the forms
   there" (i.e., prioritize real geometry over perfect semantics right
   now). Both groups get recolored into the site's ink/mid palette since
   raw ECAD exports carry no material data.
- Current GLB sizes are uncompressed and heavy: `clearnote.glb` ~14MB,
  `gige.glb` ~39MB. Fine for local review; **compress before this goes
  live** (obj2gltf supports `--draco`, or run through `gltf-transform`).
- ClearNote's callout labels (`E-INK PANEL`, `BATTERY`, etc., in
  `clearnote.html`) are **stale/approximate** — they reference an
  enclosure that isn't in the model. Only the `board` callout key
  currently has any chance of matching real geometry, and its position is
  generic, not pointing at anything specific. This still needs the
  owner's input (or the owner's own eyeballing of the rendered model) to
  attach real callouts to real components — `scripts/inspect-step.py` can
  list candidate parts by position if that's the route taken.
- Gig-E has no callouts defined at all yet (same reason).

### Design research this session's decisions are based on

Before rebuilding the landing page, I ran research (one direct `WebFetch`
of jacobschwartz.framer.ai + one background research agent on portfolio/
grid-landing-page UX conventions) rather than just eyeballing the
reference site. Key findings that shaped the actual CSS/layout decisions
in `index.html` and `main.css`:
- Keep the hero compact so the tile grid is at least partially visible
  without scrolling (`.hero--compact` in main.css).
- Square, consistently-cropped tiles read as cleaner/more professional
  than masonry for a business-pitch site.
- Tile title/tag should be **always visible**, not hover-gated — most
  visitors are mobile-first and never see hover states.
  (`.project-tile__scrim` is always rendered, not opacity:0-until-hover.)
- One deliberately larger/featured tile for the flagship project, echoing
  the site's existing "rhythm break" philosophy from the trace-line design.
- One specific CTA ("start a conversation" / freelance) beats a scatter of
  contact channels — the freelance section is the only CTA-styled block.

### Explicit rule override (see full Amendment further down in this file)

The owner overrode two original-brief rules, deliberately, after I flagged
the conflict: (1) persistent multi-page nav instead of pure
scroll-as-navigation, (2) grid-of-squares landing page instead of a full
narrative scroll on the home page. Both still apply the *original*
per-project narrative/trace-line feel **within each individual project
page** — only the site-wide top-level structure changed.

### Not done yet / open items for the next session

- **Nothing has been committed to git.** `git status` shows everything as
  modified/untracked. The owner has not said "commit this" — don't, until
  asked.
- Deploy stays off (`workflow_dispatch`-only GitHub Actions workflow, per
  earlier explicit instruction) — no live URL exists.
- Firmware/software source for ClearNote and Gig-E was promised by the
  owner but never arrived this session — the `.viewer-placeholder` blocks
  on those two pages are waiting on it.
- Real photos for Gig-E, CircuitHub, and Parrot don't exist yet (still
  `.project-tile__media--empty` / `.media__ph` placeholders).
- ClearNote/Gig-E callout labels need real component identification (see
  3D pipeline section above).
- GLB compression before going live.
- Tablet-width (~720–1100px) responsive pass — explicitly deferred earlier
  in the session ("do it after real content is in, not before").
- `npm audit` shows 2 high-severity advisories, both from `obj2gltf`'s
  dependency tree (nanoid, PostCSS) — dev-only, 0 vulnerabilities in
  production deps per `npm audit --omit=dev`. Not urgent; it's a one-time
  local conversion tool, not shipped to the browser.

---

## What this site is

A living research archive for OA-Tech — one maker's independent projects
across electrical, mechanical, and software engineering, framed as craft
and admiration rather than as a product catalog. It currently functions as
a personal portfolio / resume-in-the-meantime, and is designed to grow into
the public face of an R&D company. Treat every project as a piece of work
being exhibited, not a product being sold.

Core philosophy, in the owner's own words: **effortlessness and flow.**
Information should arrive exactly when the visitor is ready for it —
never before, never behind a click they have to go hunting for. The scroll
itself is the navigation. Nothing is out of place; if something stands out,
it is standing out on purpose, to draw attention to a specific project or
moment. Calm rhythm is the baseline; a deliberate break in that rhythm is
the reward for staying engaged.

The second core idea: **one maker, endless fields.** An EE can work in
mechanical design, software, whatever the project calls for — the throughline
is passion, not category. This should show up structurally, not just as a
bio sentence: prefer connecting projects by idea lineage ("this thermal
problem led into this enclosure material choice") over sorting them into
rigid discipline buckets.

## Visual identity

### Color

Primary palette (use as-is, do not substitute a warm/cream palette):

| Token | Hex | Role |
|---|---|---|
| `--bg` | `#f3f2fd` | Page background (light mode) |
| `--surface` | `#e6e4fb` | Cards, panels |
| `--muted-accent` | `#ceccf8` | Dividers, quiet trace line, inactive states |
| `--accent` | `#afafe7` | Active accent — links, specs, the via markers, "something happened" color |
| `--ink` | `#130f34` | Text in light mode; background in dark mode |

Dark mode is the same five colors read in reverse (`--ink` becomes the page
background, `--bg` becomes the text color). Frame this as one continuous
palette, not two separate themes — conceptually it's "day work / night
work," which fits a nightlight / blue-light-filter feeling.

Default to dark mode on load if you can determine it's a reasonable default
(e.g. respect `prefers-color-scheme`, but let dark be the implied "home"
mode conceptually). Provide an explicit, easy-to-find toggle either way.

### Typography

Three roles, strictly separated — never mix which role appears where:

1. **Display / headlines — Unbounded (bold, 700+).** Project titles and
   the hero headline are the loudest thing on the page. Do not be shy
   with size or weight here. Everything else on the page should be quiet
   *specifically so the headline can be loud* — that contrast is the point.
   (Note for later: Fraunces in italic, wonky/non-optical-sized, is a
   candidate for a future "featured project" or seasonal variant — not
   for this build, but leave the type system easy to extend.)
2. **Body — a quiet grotesk sans (Space Grotesk or similar).** Never bold,
   never competes with the headline. Line height ~1.7, restrained size.
3. **Technical / mono — JetBrains Mono or IBM Plex Mono.** Used only for
   "documentation" data: eyebrows above headlines, spec rows (revision,
   year, discipline tags), dates, part numbers, coordinates. This is the
   engineering half of the "artist and engineer" duality — never use mono
   for prose, never use body sans for specs.

### Signature element — the trace line

A thin line (the "trace") runs down the page like a PCB trace, physically
threading every project together — the visual expression of "one maker,
endless fields" and of idea lineage between projects.

- Baseline state: thin (~4px), `--muted-accent`, calm, unobtrusive, runs
  continuously through normal scroll content.
- At a genuine project transition or a moment worth emphasizing: this is
  where rhythm breaks. The trace can widen, pulse to `--accent`, or fork
  into a branch. Use this break sparingly — it only reads as intentional
  if the baseline stays calm ~90% of the time. Do not break rhythm on
  every section; reserve it for real transitions.
- **Vias as bullet points.** Anywhere a bulleted list sits along or near
  the trace (spec lists, feature lists, a project's key facts), render
  the bullet markers as vias — small filled circles with a thin ring,
  in `--accent`, visually continuous with the trace line itself rather
  than a generic `<li>` dot. This should feel literal: like the trace
  is a copper path and each list item is a via drilled into it.
- Decide early whether the trace is a straight, gallery-quiet rule, or
  literally bends/branches like real PCB routing at transitions. Prefer
  attempting the literal, bending version first — it is bolder and more
  distinctive, and easier to simplify later than to add boldness after
  the fact.

### Images

Every project section needs a designated image slot — real board photos,
renders, or process shots the owner will supply. Build the layout assuming
real photography will be dropped in (proper aspect-ratio containers,
no low-res placeholder aesthetic baked into the design). Where no image
exists yet, use a clean, minimal placeholder in `--surface` with a subtle
border — never a gray box with a broken-image icon.

## The centerpiece: 3D + scroll

This is the most important interactive feature of the site and should be
treated as a first-class build task, not an add-on.

- Each project that has a 3D model (STL → convert to glTF/GLB for the
  web) gets a **scroll-driven 3D viewer**: as the visitor scrolls through
  that project's section, the camera orbits, parts explode apart to show
  assembly/layers, and callouts can appear at specific scroll positions
  to label components. This is the "cutting edge" moment of the site —
  it should feel considered and a little impressive, not gimmicky.
- Stack: **Three.js** (or React Three Fiber if the codebase is React) for
  rendering, tied to scroll progress via **GSAP ScrollTrigger** (or a
  comparably reliable scroll-linked animation approach). Keep the same
  motion language (easing, pacing) as the rest of the site's scroll
  animations so the 3D moment feels like part of the same rhythm, with
  its own break in that rhythm where it matters (see trace-line section).
- Performance matters: lazy-load 3D assets per section (don't load every
  project's model on page load), and provide a lightweight fallback
  (static image or simple rotation) on low-power devices rather than
  forcing a heavy render everywhere.
- Respect `prefers-reduced-motion`: provide a non-animated fallback path
  that still conveys the project (static images, no scroll-hijacking)
  for visitors who need it.

## Structure / interaction notes

> **Amendment (2026-08-24):** the owner explicitly overrode two rules below
> after I flagged the conflict — this is a deliberate, informed decision,
> not drift. (1) The site is now **multi-page with a persistent nav bar**
> (every page links to every other page, always) rather than pure
> continuous-scroll-as-navigation. (2) The home page is now a **compact
> hero + a grid of square project tiles** (each linking to that project's
> own page), not a long narrative scroll through every project — modeled
> after the landing-page/project-grid pattern at jacobschwartz.framer.ai.
> The trace-line, vias-as-bullets, and full narrative scroll (hero →
> project → lineage → next project) still apply *within* each individual
> project page — they just no longer span the whole site in one continuous
> document. Keep this in mind: the "no nav menu" and "scroll is the
> navigation" language just below describes the ORIGINAL single-page
> design and is superseded for site-wide structure, but still describes
> the feel each project page should have on its own.

- No traditional nav-menu-hunting. The scroll order should be authored
  deliberately per project so each section answers the question the
  previous one raised — sequence curiosity, don't just list facts.
- Prefer connecting projects laterally (by idea/discipline lineage) over
  a flat chronological or category grid, in keeping with the "one maker,
  endless fields" idea — though a chronological thread (highschool →
  college → present) can run underneath as a subtle secondary structure,
  since this archive is also implicitly a growth narrative.
- Keep copy plain, specific, and in the owner's voice — first person,
  active voice, no corporate/marketing tone. This is a craft archive,
  not a sales page.
- Motion elsewhere on the site (not the 3D viewer) should be restrained:
  calm scroll-reveals, no scattered decorative animation. Save the
  "impressive" budget for the 3D moments and the trace-line rhythm break,
  not for every element having its own entrance animation.

## Explicitly avoid

- Warm cream/off-white background with a terracotta or clay accent —
  this is the most common AI-generated-site default right now and is
  the opposite of the rare, considered palette this project has chosen.
- Numbered step markers (01 / 02 / 03) unless the content is a genuine
  ordered sequence.
- Generic gray placeholder-with-broken-icon image boxes.
- Nav menus, hamburger icons, or anything that asks the visitor to go
  looking for information instead of receiving it through scroll.

## After the site is built

Once the working site is in a good state locally, initialize and push
the repo with:

```
echo "# OA-Tech" >> README.md
git init
git add README.md
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/Ingenieria-Olvera/OA-Tech.git
git push -u origin main
```

Do not run this until the owner confirms the site is ready to push —
treat it as a final step, not something to run automatically mid-build.
