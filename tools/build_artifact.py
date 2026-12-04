"""
Build the claude.ai artifact copy of the site into _artifact/.

  python tools/notes.py build        # refresh the Library first
  python tools/build_artifact.py

The artifact can't serve .glb files, so the 3D models live in its asset store and the pages
point at those asset URLs instead of assets/models/*.glb (which GitHub Pages serves normally).
"""
import re, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "_artifact"
TITLE = "OA·Tech V4.2"
MODELS = {
    "assets/models/gige.glb": "/_blob/f5c13c97a7dd185ade2528c86e8d6298",
    "assets/models/clearnote.glb": "/_blob/750336e7ada5af89be83d177aa7a52ae",
    "assets/models/clearnote-hero.glb": "/_blob/75224926af4e8961e43f035369d9cf75",
    "assets/models/actuator.glb": "/_blob/64620cbade69a7258730ba89cb9876b2",
}
REDIRECTS = {"gige.html", "clearnote.html", "actuator.html", "umr.html", "about.html", "factory.html"}

shutil.rmtree(OUT, ignore_errors=True)
OUT.mkdir()
for f in ROOT.glob("*.html"):
    if f.name in REDIRECTS:
        continue
    t = f.read_text(encoding="utf-8")
    for k, v in MODELS.items():
        t = t.replace(k, v)
    if f.name == "index.html":
        t = re.sub(r"<title>[^<]*</title>", f"<title>{TITLE}</title>", t, count=1)
    (OUT / f.name).write_text(t, encoding="utf-8")
shutil.copytree(ROOT / "assets", OUT / "assets", ignore=shutil.ignore_patterns("*.glb"))
print("built", OUT)
