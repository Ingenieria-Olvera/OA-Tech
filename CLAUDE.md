# OA·Tech — notes for working on this repo

The live site is the static "da Vinci notebook" design at the top of `main` (Cormorant
Garamond + Lora, gold hairlines, figure-numbered plates, scroll-driven 3D).
It replaced the earlier Vite build, which is preserved on the
`legacy-vite-site` branch along with its original design brief.

- GitHub Pages serves `main` from `/ (root)`. Every push to `main` goes live.
  Do not push unless the owner asks. Keep `.nojekyll` at the root, or Pages
  drops the `_ds/` folder.
- No build step. Edit the HTML at the repo root directly.
- The site doubles as the portfolio attached to job applications, so its
  copy must match the resume exactly. Do not upgrade claims: Mega-CAN is
  fabricated with bench bring-up in progress; ClearNote is not yet
  fabricated; the torque actuator is a calculated design study; the
  CircuitHub title is Production Operator.
- 3D models are GLBs in `models/`, quantized and simplified with
  gltf-transform (weld, simplify, quantize; no Draco, because viewer.js uses
  three.js r128 without a Draco decoder). The viewer explodes parts along Y,
  so models are exported with their main axis vertical.
- Project Parrot and the archive pages were removed from the live site until
  they have content; they still exist on `legacy-vite-site`.
