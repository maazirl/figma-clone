# Figma clone — a working design tool in the browser

**Live: https://maazirl.github.io/figma-clone/** · open `index.html` locally for the same thing.

A pixel-faithful, fully interactive recreation of Figma's editor UI and workflow, written from
scratch in vanilla HTML/CSS/JS. No frameworks, no build step, no dependencies, no network calls.

![Figma clone screenshot](docs/screenshot-selected.png)

**Try it:** open `index.html` in any modern browser — that file is the whole app (everything inlined).
A hosted copy runs on GitHub Pages.

```
.
├── index.html          ← generated single-file build (this is what GitHub Pages serves)
├── src/                ← development sources
│   ├── index.html
│   ├── style.css
│   └── js/  util · icons · state · render · panels · props · interact · io · presence · main
├── build.py            ← rebundles src/ → index.html
├── docs/               ← screenshots
└── .github/workflows/  ← GitHub Pages deployment
```

Rebuild after editing `src/`:

```bash
python3 build.py
```

---

## What's implemented

### Canvas & view
- Infinite canvas with pan (`Space` + drag, middle-mouse drag, `H` tool) and zoom
  (`⌘`/`Ctrl` + scroll at cursor, `+` / `−`, zoom bar, zoom menu).
- Zoom to fit (`⇧1`), zoom to selection (`⇧2`), zoom to 100 % (`⇧0`), 50 %/200 % presets.
- Frames render with Figma-style labels that stay constant-size at any zoom (blue when selected).
- Simulated multiplayer cursors (Ava & Marcus) drifting across the file, pan/zoom aware.

### Tools
| Tool | Key | Notes |
|---|---|---|
| Move | `V` | select, shift-click, marquee, drag, ⌘-click to deep-select |
| Frame | `F` | drag to create; preset frames from the toolbar caret / right panel |
| Shape | `R`/`O`/`L` | rectangle, ellipse, line, polygon, star (caret menu) |
| Pen | `P` | click to add points, `Enter` / `Esc` to finish → vector layer |
| Text | `T` | click to place, type inline, `Esc` to commit |
| Hand | `H` | pan |
| Comment | `C` | drop a comment pin |

All draw tools support `Shift` (constrain to square / line angle) and `Alt` (draw from centre).

### Selection & transforms
- Click, shift-click, marquee (works inside a frame — selects that frame's children).
- 8 resize handles: `Shift` keeps ratio, `Alt` resizes from centre, aspect-lock button in the panel.
- Rotation handle with `Shift` snapping to 15°; rotated-node resize math is anchored correctly.
- Snapping to sibling edges/centres + parent frame, with pink smart guides.
- Live size badge while dragging/resizing, hover outlines, cursor affordances per handle.
- `Alt`+drag duplicates; arrow keys nudge 1 px (`Shift` = 10 px); `Esc` selects the parent layer.

### Layers & structure
- Layer tree with per-type icons, expand/collapse, rename (double-click), visibility and lock,
  hover-to-highlight on canvas, auto-expand to reveal selection.
- Group `⌘G`, ungroup `⇧⌘G`, frame selection `⌥⌘G`, duplicate `⌘D`, delete, copy/paste,
  bring forward/backward/to front/to back, full right-click context menus.
- Pages: add, rename, duplicate, delete, switch.

### Properties panel (Design tab)
- Alignment (6), distribute H/V, flip H/V, rotate 90°, swap dimensions.
- X / Y / W / H / rotation / corner radius with scrubbable labels.
- Auto layout (vertical / horizontal, gap, padding, alignment) — real reflow.
- Appearance: opacity, blend mode, clip content.
- Fill & stroke with a full HSV colour picker (saturation/value area, hue + alpha sliders, hex and
  opacity fields, swatch palette, remove).
- Effects: drop shadows (x, y, blur, colour, visibility); export section (PNG/SVG/JPG/JSON + scale).
- Typography panel for text: family, weight, size, line height, letter spacing, horizontal and
  vertical alignment, underline / strikethrough, auto-width.

### Other panels
- **Prototype**: click → navigate interactions between frames, flow starting point, Present.
- **Inspect**: measurements, styles and a copy-able CSS block.
- **Assets**: local colour styles & text styles scraped from the file, one-click apply.
- **Present mode**: full-screen scaled frames, arrow-key navigation, click-through prototype links.

### Files
- Autosave to `localStorage` (restores on reload), new file, open/save JSON, export the whole file.
- Export any selection to PNG / SVG / JPG / JSON (real vector → raster pipeline, no server).
- Drop an image file onto the canvas to place it.

### Keyboard shortcuts
Press `⌘/` in the app for the full sheet.

`V F R O L T P H` tools · `⌘Z` / `⇧⌘Z` undo/redo · `⌘D` duplicate · `⌘G` / `⇧⌘G` group ·
`⌘A` select all · `⌘C/X/V` clipboard · `⌘]` / `⌘[` reorder · `⇧A` auto layout ·
`⇧H` / `⇧V` flip · `⌘\` toggle panels · `Space` pan · `⌘scroll` zoom.

---

## Deploy (GitHub Pages)

`index.html` at the repository root is the entire app, so Pages serves it directly with no build
step. This repo is already live at **https://maazirl.github.io/figma-clone/**.

Pages is configured as **Deploy from a branch → `main` → `/ (root)`**. To do the same on a fork:

1. Push the project to a public repository (branch `main`).
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   then pick **`main`** and **`/ (root)`** and save.
3. The site appears at `https://<user>.github.io/<repo>/` within a minute.

Prefer GitHub Actions instead? Add a workflow that uploads `index.html` with
`actions/upload-pages-artifact` and `actions/deploy-pages`, and set the Pages source to
*GitHub Actions*.

## Notes on fidelity
The UI recreates Figma's dark editor: a 48 px toolbar with the tool cluster and file breadcrumb,
240 px sidebars with File/Assets and Design/Prototype/Inspect tabs, an 11 px type scale, `#2C2C2C`
panels on a `#1E1E1E` canvas, the `#0D99FF` accent, a floating zoom bar, toasts, popovers and
context menus.

Known simplifications: booleans, component instancing, masks, layer drag-reorder and real
multiplayer (WebSocket CRDT) are not implemented; text measurement uses the browser's own layout
rather than Figma's font engine, so line breaks can differ by a pixel or two.
