# OA·Tech

Portfolio of Jonathan Olvera-Aguilera: robotics hardware, PCBs, and firmware.

Live: https://ingenieria-olvera.github.io/OA-Tech/

## Layout

Everything at the top of `main` is the site. It is plain static HTML with no build step.

    index.html       home: hero + the five works
    clearnote.html   ClearNote, rigid-flex e-ink notepad (3D, folds on the flex)
    gige.html        Mega-CAN, Gigabit Ethernet to CAN gateway (3D + inspector)
    umr.html         UMass Robotics: Rover, Wobble, ShoeMass + system diagram
    actuator.html    Torque actuator design study (3D + inspector)
    factory.html     CircuitHub and The Grid
    about.html       About
    freelance.html   Freelance
    resume.pdf       Current resume (linked from nav and footer)

    viewer.js        scroll engine and WebGL viewers (three.js r128 from jsDelivr)
    support.js       component runtime
    _ds/             type and colour tokens
    images/          board renders, diagram
    models/          compressed GLBs (quantized, simplified)
    .nojekyll        keeps Pages from ignoring _ds/

## Deploy

GitHub Pages serves `main` from `/ (root)` (Settings → Pages → Deploy from a
branch → main → / (root)). Push to `main` and the site updates in a minute
or two. `.nojekyll` must stay at the top, or Pages drops the `_ds/` folder.

## Run locally

Serve over HTTP, not `file://` (the models are fetched at runtime):

    python3 -m http.server 8000

## Updating the resume

Replace `resume.pdf` and push.

## History

The earlier Vite build of this site (purple palette, project grid) is kept
on the `legacy-vite-site` branch.
