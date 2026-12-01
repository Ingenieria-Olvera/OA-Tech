# OA-Tech V4.2

The site is plain HTML now. Edit the pages directly; nothing generates them.

    *.html       the 12 pages (index, library, shop projects, hall studies, freelance),
                 plus redirect pages for the old addresses (gige, clearnote, actuator, umr, about, factory)
    assets/      CSS, scripts, images, 3D models (assets/models); assets/notes.js is built from the Library
    notes/       Library notes copied from the vault (only ones listed in library.yaml)
    library.yaml which notes are public
    tools/       notes.py (sync + build the Library), build_artifact.py (claude.ai copy)

Preview: open index.html in a browser. GitHub Pages serves this folder as-is (main, / root).

Add a 3D model to any page: put the .glb in assets/models/ and drop in
`<div class="mv" data-model="assets/models/NAME.glb" data-label="Name"></div>` plus
`<script src="assets/model-viewer.js"></script>`.

Sharing rule for every project: say what is good, what is wrong and how it works.
No schematics and no source code, unless a project is deliberately opened up.
Notes with `withhold_code: true` in library.yaml have their code blocks removed,
both on the page and in the copy under notes/.

See LIBRARY.md for publishing notes.
