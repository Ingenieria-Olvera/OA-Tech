# The Library: how notes get from Obsidian to oa-tech.dev

Your vault stays where it is. Only notes you list in `library.yaml` are ever copied out.

## Publish a note (3 steps)

1. **List it** in `library.yaml`:

   ```yaml
   - no: "0032"                      # next free RFD number
     title: "What the note is about"
     project: ClearNote              # must match a name under projects:
     field: Electrical
     state: Draft                    # Prediscussion | Discussion | Draft | Published
     date: 2026-12-01
     source: Electrical Engineering/Projects/Clear Note/My note.md   # path inside the Mechatronics folder
     publish: true
   ```

2. **Copy and build** (PowerShell, from the repo folder):

   ```powershell
   python tools/notes.py sync --vault "C:\Users\jonny\OneDrive\Documents\Cross _ Study\Mechatronics"
   python tools/notes.py build
   ```

   `sync` copies the listed notes into `notes/` and their embedded images into `assets/notes/`.
   `build` turns them into `assets/notes.js`, which `library.html` reads.
   Open `library.html` in a browser to check it.

3. **Commit and push** (`notes/`, `assets/notes.js`, `assets/notes/`). GitHub Pages serves the repo root, so it is live within a minute or two.

To take a note down: set `publish: false` (or delete the entry), then delete `notes/<no>.md`, build, and push.

## What the converter handles

| In Obsidian | On the site |
|---|---|
| `[[Other note]]`, `[[Other note\|label]]` | A link to that note if it's published, plain text if it isn't |
| `![[image.png]]` | The image, copied from anywhere in the vault |
| `![alt](Images/x.png)` | The image, if the file exists next to the note |
| Tables, code fences, task lists, callouts | Rendered in the site style, with code highlighting |
| `C:\Users\jonny\...` paths | Shortened to the last folder name |
| `claude.ai/artifact/...` links | Kept as text only, because those pages are private |
| YAML front matter | Used for date/title if `library.yaml` leaves them blank; never shown |
| Leading `# Title` | Dropped, because the page already shows the title |

Link to a note from anywhere on the site with `library.html#0004`.

## Setup once

```powershell
pip install -r tools/requirements.txt
```

GitHub Pages: branch `main`, folder `/ (root)`.
