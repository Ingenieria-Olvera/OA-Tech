# OA·Tech

Portfolio of Jonathan Olvera-Aguilera: robotics hardware, PCBs, and firmware.

Live: https://ingenieria-olvera.github.io/OA-Tech/

## Layout

Everything served lives in `site/`. It is plain static HTML with no build step.

    site/index.html       home: hero + the five works
    site/clearnote.html   ClearNote, rigid-flex e-ink notepad (3D, folds on the flex)
    site/gige.html        Mega-CAN, Gigabit Ethernet to CAN gateway (3D + inspector)
    site/umr.html         UMass Robotics: Rover, Wobble, ShoeMass + system diagram
    site/actuator.html    Torque actuator design study (3D + inspector)
    site/factory.html     CircuitHub and The Grid
    site/about.html       About
    site/freelance.html   Freelance
    site/resume.pdf       Current resume (linked from nav and footer)

    site/viewer.js        scroll engine and WebGL viewers (three.js r128 from jsDelivr)
    site/support.js       component runtime
    site/_ds/             type and colour tokens
    site/images/          board renders, diagram
    site/models/          compressed GLBs (quantized, simplified)
    site/.nojekyll        keeps Pages from ignoring _ds/

## Deploy

Push to `main`. `.github/workflows/deploy.yml` publishes `site/` to the
`gh-pages` branch. Pages serves that branch.

## Run locally

Serve over HTTP, not `file://` (the models are fetched at runtime):

    cd site && python3 -m http.server 8000

## Updating the resume

Replace `site/resume.pdf` and push.

## History

The earlier Vite build of this site (purple palette, project grid) is kept
on the `legacy-vite-site` branch.
