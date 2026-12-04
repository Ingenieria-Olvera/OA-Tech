# OA·Tech — notes for working on this repo

The live site is **V4.2**, an open lab notebook: paper #F5F3EE / navy #130F34, Cormorant Garamond +
Lora + IBM Plex Mono, a cursor-following 3D ClearNote on the landing page. The Hall holds finished
studies (ClearNote, ARCH v1, Mega-CAN); the Shop holds work in progress (SEVEN, EMBER, PARROT,
torque actuator, AR glasses / ARCH v2, OA-Tech × UMass Robotics); the Library holds the notes.
The previous "da Vinci notebook" design is in this repo's history; the Vite build before it is on
the `legacy-vite-site` branch.

- GitHub Pages serves `main` from `/ (root)`. Every push to `main` goes live.
  Do not push to `main` unless the owner asks; open a pull request instead. Keep `.nojekyll`.
- No build step for pages. Edit the HTML at the repo root directly. Shared files live in `assets/`.
- The Library is the one generated piece: `library.yaml` lists which notes are public,
  `tools/notes.py sync` copies them from the Obsidian vault into `notes/`, and
  `tools/notes.py build` writes `assets/notes.js`. See `LIBRARY.md`.
- Sharing rule for every project: say what is good, what is wrong and how it works. No schematics
  and no source code unless a project is deliberately opened up. Notes marked `withhold_code` lose
  their code blocks on the page and in `notes/`.
- The site doubles as the portfolio attached to job applications, so its copy must match the resume
  exactly. Do not upgrade claims: Mega-CAN is fabricated and bench-proven end to end with one motor (2026-12-02); integration on the robot is next; ClearNote is
  not yet fabricated; the torque actuator is a calculated design study (finished in CAD); the
  CircuitHub title is Production Operator.
- Don't name people (mentors, teammates, clients) until they've agreed to it.
- 3D models are GLBs in `assets/models/`, shown with `assets/model-viewer.js` (three.js r128 from
  jsDelivr, with the meshopt decoder; no Draco). Add one to any page with
  `<div class="mv" data-model="assets/models/NAME.glb" data-label="Name"></div>` and the script tag.
  The viewer explodes parts along Y, so export models with the main axis vertical.
  `clearnote-hero.glb` is the landing-page model and is also used on the ClearNote study.
- Old addresses (gige, clearnote, actuator, umr, about, factory .html) are redirect pages; keep them
  so links already shared keep working.
- `tools/build_artifact.py` builds the claude.ai preview copy (models there come from its asset store).
