"""
OA-Tech Library: turns Obsidian notes into the site's Library.

Two commands (run from the repo root):

  python tools/notes.py sync  --vault "C:/Users/jonny/OneDrive/Documents/Cross _ Study/Mechatronics"
      Copies every note listed in library.yaml (plus the images it embeds)
      from your vault into notes/. Nothing else in the vault is touched or copied.

  python tools/notes.py build
      Reads notes/ + library.yaml and writes assets/notes.js, which
      site/library.html loads. The GitHub Action runs this on every push.

A note is public only if it is listed in library.yaml with publish: true.
"""
import argparse, html, json, re, shutil, sys
from pathlib import Path

import markdown, yaml
from pygments.formatters import HtmlFormatter
from pygments.style import Style
from pygments.token import Comment, Keyword, Name, Number, Operator, String, Token

ROOT = Path(__file__).resolve().parent.parent
NOTES_DIR = ROOT / "notes"
IMG_DIR = ROOT / "assets" / "notes"
MANIFEST = ROOT / "library.yaml"
OUT_JS = ROOT / "assets" / "notes.js"
def safe(name):
    return re.sub(r"[^A-Za-z0-9._-]+", "-", name)


IMG_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"}


class Paper(Style):
    background_color = "#F1EEE6"
    styles = {Token: "#130F34", Comment: "italic #7A7486", Keyword: "#4B3FA8", Name.Function: "#130F34 bold",
              Name.Builtin: "#4B3FA8", String: "#7A4B2A", Number: "#7A4B2A", Operator: "#4B3FA8"}


def load_manifest():
    m = yaml.safe_load(MANIFEST.read_text(encoding="utf-8")) or {}
    m.setdefault("projects", [])
    m.setdefault("notes", [])
    for n in m["notes"]:
        if False in n:  # YAML 1.1 reads the key `no` as boolean false
            n["no"] = n.pop(False)
        n["no"] = str(n["no"]).zfill(4)
        for k in ("date", "field", "title"):
            if k in n and n[k] is not None:
                n[k] = str(n[k])
    return m


def split_front_matter(text):
    if text.startswith("---"):
        end = text.find("\n---", 3)
        if end != -1:
            try:
                meta = yaml.safe_load(text[3:end]) or {}
            except yaml.YAMLError:
                meta = {}
            return meta, text[end + 4:].lstrip("\n")
    return {}, text


# ---------- sync: vault -> notes/ ----------
def cmd_sync(vault):
    vault = Path(vault).expanduser()
    if not vault.is_dir():
        sys.exit(f"Vault not found: {vault}")
    m = load_manifest()
    NOTES_DIR.mkdir(exist_ok=True)
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    by_name = {}
    for p in vault.rglob("*"):
        if p.suffix.lower() in IMG_EXT:
            by_name.setdefault(p.name, p)
    for n in m["notes"]:
        src = n.get("source")
        if not src or not n.get("publish"):
            continue
        sp = vault / src
        if not sp.exists():
            print(f"  missing  {n['no']}  {src}")
            continue
        dst = NOTES_DIR / f"{n['no']}.md"
        shutil.copy2(sp, dst)
        if n.get("withhold_code"):  # private code never reaches the public repo either
            t = dst.read_text(encoding="utf-8", errors="replace")
            dst.write_text(re.sub(r"^```[^\n]*\n.*?^```[ \t]*$", "*(code withheld)*", t, flags=re.S | re.M), encoding="utf-8")
        body = sp.read_text(encoding="utf-8", errors="replace")
        for name in re.findall(r"!\[\[([^\]|#]+)", body):
            hit = by_name.get(name.strip())
            if hit:
                shutil.copy2(hit, IMG_DIR / safe(hit.name))
            else:
                print(f"  image not found in vault: {name}")
        for rel in re.findall(r"!\[[^\]]*\]\(([^)\s]+)\)", body):
            if rel.startswith("http"):
                continue
            rp = (sp.parent / rel.replace("%20", " ")).resolve()
            if rp.exists():
                shutil.copy2(rp, IMG_DIR / safe(rp.name))
        print(f"  copied   {n['no']}  {src}")


# ---------- build: notes/ -> assets/notes.js ----------
def convert(body, n, link_map, img_override):
    path_re = re.compile(r"`?[A-Za-z]:\\Users\\[^`\s]*`?")

    def code_safe(fn, text):
        # apply fn outside fenced code blocks only
        parts = re.split(r"(^```.*?^```)", text, flags=re.S | re.M)
        return "".join(p if p.startswith("```") else fn(p) for p in parts)

    def prose(t):
        # local Windows paths -> just the last folder name
        t = path_re.sub(lambda mm: "`" + re.split(r"[\\/]", mm.group(0).strip("`").rstrip("\\"))[-1] + "`", t)
        # private claude.ai artifact links -> plain text
        t = re.sub(r"\[([^\]]+)\]\(https://claude\.ai/[^)]+\)", r"\1", t)
        # embeds
        def emb(mm):
            name = mm.group(1).split("|")[0].strip()
            if Path(name).suffix.lower() in IMG_EXT:
                f = img_override.get(name, safe(name))
                return f'\n\n<figure class="nimg"><img src="assets/notes/{html.escape(f)}" alt="{html.escape(Path(name).stem)}" loading="lazy"><figcaption>{html.escape(Path(name).stem)}</figcaption></figure>\n\n'
            return ""
        t = re.sub(r"!\[\[([^\]]+)\]\]", emb, t)
        # standard md images with local paths
        def mdimg(mm):
            alt, src = mm.group(1), mm.group(2)
            if src.startswith("http"):
                return mm.group(0)
            name = Path(src.replace("%20", " ")).name
            f = img_override.get(name, safe(name))
            return f'\n\n<figure class="nimg"><img src="assets/notes/{html.escape(f)}" alt="{html.escape(alt)}" loading="lazy"><figcaption>{html.escape(alt)}</figcaption></figure>\n\n'
        t = re.sub(r"!\[([^\]]*)\]\(([^)\s]+)\)", mdimg, t)
        # wikilinks
        def wl(mm):
            inner = mm.group(1)
            target, _, alias = inner.partition("|")
            target = target.split("#")[0].strip()
            label = alias.strip() or Path(target).name
            no = link_map.get(Path(target).name.lower())
            return f'<a class="nlink" href="#{no}" data-goto="{no}">{html.escape(label)}</a>' if no else label
        t = re.sub(r"\[\[([^\]]+)\]\]", wl, t)
        # bare URLs -> links (skip ones already inside markdown links, angle brackets or backticks)
        t = re.sub(r"(?<![(<\[`\"'=])\b(https?://[^\s)<>`\]]+[^\s)<>`\].,;:])", r"<\1>", t)
        # task lists
        t = re.sub(r"^(\s*)- \[ \] ", r"\1- ☐ ", t, flags=re.M)
        t = re.sub(r"^(\s*)- \[[xX]\] ", r"\1- ☑ ", t, flags=re.M)
        # Obsidian allows a list right under a line of text; Python-Markdown needs a blank line
        t = re.sub(r"^((?![ \t]*(?:[-*+]|\d+[.)]) )[^\n|>#].*)\n(?=[ \t]*(?:[-*+]|\d+[.)]) )", r"\1\n\n", t, flags=re.M)
        # callouts  > [!note] Title
        t = re.sub(r"^> \[!(\w+)\][+-]? ?(.*)$", lambda mm: f"> **{(mm.group(2) or mm.group(1)).strip()}**", t, flags=re.M)
        return t

    if n.get("withhold_code"):
        body = re.sub(r"^```[^\n]*\n.*?^```[ \t]*$", "<div class=\"stub\">Code withheld. This note describes how it works; the source stays private.</div>", body, flags=re.S | re.M)
    body = code_safe(prose, body)
    # drop a leading H1 (the page already shows the title)
    body = re.sub(r"\A\s*# [^\n]*\n", "", body)
    md = markdown.Markdown(extensions=["tables", "fenced_code", "codehilite", "sane_lists", "toc"],
                           extension_configs={"codehilite": {"noclasses": True, "pygments_style": Paper, "guess_lang": False},
                                              "toc": {"permalink": False}})
    out = md.convert(body)
    out = out.replace("<table>", '<div class="ntable"><table>').replace("</table>", "</table></div>")
    return out


def cmd_build():
    m = load_manifest()
    notes = [n for n in m["notes"] if n.get("publish")]
    link_map = {}
    for n in notes:
        if n.get("source"):
            link_map[Path(n["source"]).stem.lower()] = n["no"]
    out = []
    for n in notes:
        src = NOTES_DIR / f"{n['no']}.md"
        meta, body = ({}, "")
        if src.exists():  # vault copies and notes written straight into notes/
            meta, body = split_front_matter(src.read_text(encoding="utf-8", errors="replace"))
        rec = {k: str(n.get(k) or meta.get(k) or "") for k in ("no", "title", "project", "field", "state", "date", "summary")}
        rec["date"] = rec["date"] or str(meta.get("date", "")) or "Undated"
        if body:
            rec["html"] = convert(body, n, link_map, n.get("images") or {})
            rec["text"] = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", rec["html"]))[:6000]
        else:
            rec["html"] = ""
            rec["text"] = ""
        out.append(rec)
        print(f"  {rec['no']}  {rec['project']:<15} {rec['title']}  ({len(rec['html'])//1024} KB)")
    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUT_JS.write_text("window.OA_NOTES=" + json.dumps({"projects": m["projects"], "notes": out}, ensure_ascii=False) + ";\n", encoding="utf-8")
    print(f"wrote {OUT_JS.relative_to(ROOT)}  ({len(out)} notes)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("sync"); s.add_argument("--vault", required=True)
    sub.add_parser("build")
    a = ap.parse_args()
    cmd_sync(a.vault) if a.cmd == "sync" else cmd_build()
