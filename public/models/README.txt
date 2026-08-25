Web-ready 3D models (glTF/GLB) live here — clearnote.glb, gige.glb.

Raw .step CAD source files live in cad/ at the repo root, NOT in this
folder — this folder is served verbatim to the public site, and the raw
source files aren't needed by the browser (only the .glb is loaded), so
keeping them out of public/ keeps the deployed site from shipping 30MB of
dead weight.

How they're generated (raw ECAD STEP export -> web GLB):
  1. Export the board from your ECAD tool as STEP (KiCad/Altium: File >
     Export > STEP). Drop it in cad/, e.g. cad/ClearNote.step.
  2. Tessellate + regroup it into an OBJ with FreeCAD (headless):
       "C:\Program Files\FreeCAD 1.0\bin\freecadcmd.exe" scripts/step-to-obj.py cad/ClearNote.step scratch/clearnote.obj
     This groups every solid in the STEP into exactly two OBJ objects:
       o board       - the largest, flattest, thinnest solids (the PCB
                        substrate itself)
       o components  - everything else (every placed part)
     and remaps CAD's Z-up axes to glTF's Y-up on write.
  3. Convert the OBJ to a binary GLB with obj2gltf (already a devDependency):
       npx obj2gltf -i scratch/clearnote.obj -o public/models/clearnote.glb --binary
  4. Wire it up: on the project's HTML page, set
       <div class="viewer-stage" data-model="./models/clearnote.glb">
     src/js/viewer.js explodes "components" away from "board" on scroll and
     recolors both into the site's own ink/mid palette (raw ECAD exports
     carry no material data).

Why two groups instead of one part per component: a raw ECAD STEP export
has hundreds of unnamed solids (every resistor, cap, connector is its own
body) with no semantic labels — there's no reliable way to auto-detect
"this one is the ESP32" from geometry alone. Exploding everything
individually would also just look like noise. The "populated board lifts
to reveal the bare board" reveal is the honest, considered version of
what's actually in the file.

If you want per-component callouts (e.g. "ESP32-S3 here"), that needs
either manually identifying parts by their position (see
scripts/inspect-step.py for a script that lists candidate components by
size/position) or a labeled ECAD export, then adding matching
data-callout="key" divs + CALLOUTS entries in src/js/viewer.js.

Once real assembled-device CAD exists (enclosure, battery, etc. — not yet
modeled for ClearNote as of this writing), the same pipeline still works;
just note the real part names in step 2 so viewer.js's callout matching
groups them meaningfully instead of only board/components.
