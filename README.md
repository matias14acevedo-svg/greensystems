# GreenSystems

**A dependency-free design system for technical clarity.** Dark canvas, silver linework, electric lime accent, 163 outline icons, twenty flowchart shapes, tables, macOS and Windows terminal windows, statistical charts, entity relationship diagrams, and a validated JSON-to-SVG generator.

[![Version](https://img.shields.io/badge/version-2.0.0-B9F21D?style=flat-square&labelColor=101214)](CHANGELOG.md)
[![Icons](https://img.shields.io/badge/icons-163-B9F21D?style=flat-square&labelColor=101214)](docs/icons.md)
[![Dependencies](https://img.shields.io/badge/dependencies-0-C7CCCE?style=flat-square&labelColor=101214)](package.json)
[![License](https://img.shields.io/badge/license-PolyForm%20Noncommercial-C7CCCE?style=flat-square&labelColor=101214)](LICENSE)

![GreenSystems social preview](assets/brand/social-preview.svg)

GreenSystems is a reusable visual system for software architecture, workflows, organization charts, data models, dashboards, technical infographics, and statistical charts. It ships as design tokens, composable SVG modules, a lightweight generator, a browsable gallery, and project-level skills for AI coding agents.

## What's included

- **163 outline icons** on a 24 × 24 grid, each with one restrained lime detail. Accent and mono tones, inline fragments, tiles, badges, standalone SVGs, a sprite, and a JSON manifest.
- **150 line illustrations**: computers and components; routers, switches from 5 to 24 ports, access points, PoE, RJ45 connectors, patch cables and wall jacks; a satellite internet kit (flat dish, self-aligning dish, router front and back, coiled dish cable, alignment and Wi-Fi screens on a phone, and the whole setup); buildings and energy; viruses, antivirus, bugs, errors and lost connections; people and teams that blink; office app windows (documents, spreadsheets, slides, mail, meetings, cloud files and more) an office suite with its apps floating around a hub, and 20 animated app icons (documents, spreadsheet, slides, mail, chat, cloud files, sites, notes, tasks, forms, reports, automation, security, AI assistant, bookings, to-do, whiteboard, video, devices, browser) with original drawings, no product logos; servers (tower, blade, cloud), databases (replicas, backup), a data table, a code file, code editor, terminal, code branches and an API; pictures, photos, video, film, a camera, a video camera, music, audio and video files, headphones, a CD and a USB drive; screwdrivers, a cordless drill, a toolbox, a wrench and hammer, a safety helmet, an electric car and an electric pickup; phones with a camera island and a punch-hole camera, tablets (iPad-like and Android), a crescent moon, a lit and a burnt-out light bulb, fire, a phone charger, a UPS and a ticked checklist, and a person taking a photo (no language, car or phone logos: search by the name and write the language, as PY, JS or SQL, on the code file). They scale to any size, carry a model or app name as text, move, and can trace their lines when they appear.
- **SVG component library** for nodes, connectors, groups, org charts, flowcharts, architecture maps, entity relationship diagrams, and dashboards.
- **Shape catalogue**: twenty shapes with fixed meanings — documents, manual steps, subprocesses, delays, queues, clouds, notes, callouts, block arrows, chevron steps and actors.
- **Tables**: comparison matrix, RACI matrix, key-value sheet and people roster.
- **Windows and terminals**: macOS and Windows frames, prompt lines, and commands that type themselves once.
- **Connector grammar** with eighteen arrowheads in three families (direction, structure, cardinality), start/end/both placement, and six opt-in motion variants. Markers are generated on demand and stop under reduced motion.
- **Animated diagrams**: one-shot node entrances, timed connectors, org-chart hierarchies that grow from the parent, and a one-switch `"motion": "build"` for JSON specs.
- **Background music**: eighteen original tracks composed in code with Web Audio (slow, 8-bit, cheerful, sad, tutorial, news, piano, electronic, techno, corporate, inspiring, ambient, lo-fi, jazz, hip-hop, tropical, epic, suspense), no audio files; they play in the editor, the interactive presentation and the video, Reels and Story exports. Or upload your own music in the editor: it stays in your browser and goes into your exports.
- **Statistical charts**: line, area, bar, histogram, normal distribution, donut, progress, legends, and data tables. Charts and tables can build in when they appear (`grow`): bars grow, lines draw, donuts sweep, rows enter one by one.
- **JSON generator** with orthogonal edge routing, node icons, service/person/metric/entity nodes, text wrapping, and accessible output.
- **Interactive HTML export**: one self-contained page with details on hover, a pinned panel, search, pan and zoom, slide-by-slide presentation with a framing camera, and export to SVG, PNG, JSON and PDF.
- **Diagram editor**: a reference editor for diagrams and org charts — shape library, drag, resize and connect on an 8 px grid, properties, slides, undo, validation and export — built on the same renderer.
- **Tree layout**: an opt-in helper that arranges a hierarchy as a centred top-down tree.
- **Spec validation**: a dependency-free runtime validator with path-level errors, plus a JSON Schema for editor completion.
- **Design tokens** as JSON and CSS custom properties: an eight-colour main palette and self-hosted Chakra Petch and Lazenby Computer typography.
- **Font catalogue** with licences, and a local-only folder for faces that must not be redistributed.
- **Gallery** with a visual overview, an animated connector board, arrowhead, shape, table, window, typography and palette catalogs, and an interactive icon explorer.
- **Three agent skills** for Codex, Claude Code, and OpenCode — the design system, interactive diagrams, and editor interfaces — mirrored from one canonical source.
- **Quality tooling**: Node built-in tests, example validation, deterministic asset builds, and skill-mirror checks.

No third-party npm packages. No runtime framework. Node.js 18+.

## Quick start

```bash
npm test                 # Node built-in test suite
npm run validate         # validate JSON examples and SVG showcases
npm run build            # rebuild icons, showcases and brand assets
npm run check            # full quality gate
npm run generate -- examples/architecture-advanced.json --svg --out dist/architecture.svg
npm run generate -- examples/org-chart-interactive.json --interactive
npm run gallery          # http://localhost:4173/gallery/ and /editor/
```

On Windows PowerShell, use `npm.cmd` if script execution is restricted.

## Gallery

The gallery is a static site served from the repository root:

```bash
npm run gallery
```

- `http://localhost:4173/gallery/` — overview, animated connectors, arrowhead catalog, showcases, type specimen, quick start.
- `http://localhost:4173/gallery/icons.html` — search, filter, inspect, copy and download icons.
- `http://localhost:4173/gallery/illustrations.html` — the 150 illustrations moving: search, filter by group, write text on them, trace their lines, copy the SVG or the diagram node, download.

## Interactive diagrams

```bash
npm run generate -- examples/org-chart-interactive.json --interactive
```

Writes `dist/org-chart-interactive.interactive.html`: hover a card for its details, click to pin them, press `P` to present it slide by slide, `E` to export. Add `info`, `details` and `slides` to any specification; without them the page still offers search, zoom, automatic slides and exports. See [interactive export](docs/interactive.md).

## Editor

```bash
npm run gallery
```

- `http://localhost:4173/editor/` (also linked from the gallery navigation) — place shapes, geometry, icons, charts, tables and text, connect them with fourteen connector styles, colour single words or sentences and make text appear word by word, write hover text and slides, tidy an org chart, and export JSON, SVG, PNG, PDF, video, GIF, the interactive page, or 1:1, 16:9, 9:16, 3:4 and 4:5 formats (one ZIP with all of them), plus vertical MP4 for Instagram Reels and Stories encoded frame by frame. A document can hold several independent sheets, with tabs to switch, add, duplicate, move and delete them. Upload, drop or paste images; give the document its own palette, by hand or taken from an image; and present with or without animation. The interface is in English or Spanish. See [editor](docs/editor.md).

## Icons

```js
import { icon, iconTile, iconSvg } from "./src/svg/icons.js";

icon("database", { x: 24, y: 24, size: 28 });
iconTile(24, 24, { name: "database", size: 40, accent: true });
iconSvg("database", { color: "#F3F5F5", accent: "#B9F21D" });
```

Icons are grouped into navigation, actions, files, data, infrastructure, networking, security and connectivity, development, AI and models, people and organization, flow, status, and devices. See the [icon catalogue](docs/icons.md) or the [interactive explorer](gallery/icons.html).

## Connectors

```js
import { connector, svg, theme } from "./src/svg/index.js";

const link = connector([[120, 180], [320, 180]], {
  color: theme.accent,
  width: 2,
  arrow: { start: "circle", end: "crowfoot" },
  animate: "flow",
});

svg(link, { title: "Request path" });
```

Eighteen arrowheads in three families. Direction: `triangle`, `open`, `chevron`, `double`, `harpoon`, `cross`. Structure: `diamond`, `diamond-open`, `triangle-open`, `circle-open`, `square`. Cardinality: `bar`, `circle`, `crowfoot`, `one-only`, `zero-one`, `one-many`, `zero-many`. Place them with `arrow: { shape, at: "start" | "end" | "both" }` or mix ends with `{ start, end }`. Motions: `flow`, `draw`, `dash`, `node`, `pulse`, `travel`. `svg()` defines only the markers a document uses and includes the motion CSS automatically. See the [component library](docs/svg-component-library.md).

## Motion

Motion is opt-in. A structure builds once in reading order and then holds; only state, such as an active path, loops.

```js
import { reveal, personCard, teamCard, hierarchyConnector, svg } from "./src/svg/index.js";

const content = `
  ${hierarchyConnector(550, 149, [225, 590], 255, { animate: "draw", delay: 0.7, duration: 0.9 })}
  ${reveal(personCard(430, 65, { name: "Chief Technology Officer", role: "Technology", width: 240 }), { delay: 0.2 })}
  ${reveal(teamCard(95, 255, { name: "Engineering", width: 260 }), { delay: 1.5, order: 0 })}
  ${reveal(teamCard(460, 255, { name: "Data & AI", width: 260 }), { delay: 1.5, order: 1 })}
`;

svg(content, { width: 1100, height: 480, title: "Technology organization" });
```

In a JSON spec, one line animates the whole diagram: nodes reveal level by level and each edge draws after its source.

```json
{ "title": "Technology organization", "motion": "build", "nodes": [], "edges": [] }
```

Everything is CSS inside the SVG, with no script, so it plays in a browser, in an `<img>`, and in a GitHub README. All motion stops under `prefers-reduced-motion`. See `examples/library-organigram-motion.svg` and `examples/org-chart-animated.json`.

## Charts

```js
import { lineChart, histogram, barChart, donutChart, theme } from "./src/svg/index.js";

lineChart(80, 160, 720, 260, [traffic, baseline], {
  labels: ["00", "04", "08", "12", "16", "20", "24"],
  colors: [theme.accent, theme.lineStrong],
});
```

Charts are plain SVG fragments: no canvas, no chart library, no runtime. See the [component library](docs/svg-component-library.md) for signatures.

## Generator

```json
{
  "title": "Incident response",
  "description": "Alert to resolution with escalation.",
  "nodes": [
    { "id": "alert", "type": "event", "label": "Alert", "x": 80, "y": 245 },
    { "id": "triage", "label": "Initial triage", "subtitle": "Classify severity", "x": 220, "y": 252 },
    { "id": "decision", "type": "decision", "label": "Critical?", "x": 465, "y": 242, "width": 150, "height": 90 }
  ],
  "edges": [
    { "from": "alert", "to": "triage" },
    { "from": "triage", "to": "decision", "label": "REVIEW" }
  ]
}
```

```bash
npm run generate -- examples/flowchart-advanced.json --svg --out dist/flow.svg
```

Text, geometry, icon, chart and table nodes turn the same JSON into slides and social posts, with colour per word or sentence and text that appears word by word, sentence by sentence or letter by letter:

```bash
npm run generate -- examples/content-kit.json --svg --format all
```

`--format` fits the diagram into `1:1`, `16:9`, `9:16`, `3:4` or `4:5` (or `all`), one file per format.

The generator positions nodes exactly where you place them and routes edges between node borders. It is not an automatic layout engine. Specs are validated before rendering, and `"$schema": "../schema/diagram.schema.json"` gives editors completion and inline errors. See the [generator documentation](docs/generator.md).

## Entity relationship diagrams

```js
import { entity, connector, svg } from "./src/svg/index.js";

const content = `
  ${connector([[400, 255], [520, 255]], { label: "places", arrow: { start: "bar", end: "crowfoot" } })}
  ${entity(100, 160, 300, 190, "CUSTOMER", { fields: [{ name: "id", type: "uuid", key: "PK" }, "email"] })}
  ${entity(520, 160, 300, 190, "ORDER", { accent: true, fields: [{ name: "customer_id", type: "uuid", key: "FK" }] })}
`;

svg(content, { title: "Sales schema" });
```

Cardinality is carried by the connector ends: `bar` is one, `crowfoot` is many, `circle` is zero or optional, and the compound heads `one-only`, `zero-one`, `one-many` and `zero-many` state both limits in one head. The same diagram works from JSON with `"type": "entity"`; see `examples/er-diagram.json`.

## Shapes and tables

```js
import { shape, raciMatrix, keyValueTable, svg } from "./src/svg/index.js";

const content = `
  ${shape("manual-input", 80, 80, 180, 68, "Request form")}
  ${shape("document", 320, 80, 180, 72, "Approval record", { accent: true })}
  ${raciMatrix(80, 200, {
    width: 620,
    roles: ["Lead", "Design", "Platform"],
    tasks: [{ label: "Publish the diagram", assign: ["A", "R", "C"] }],
  })}
  ${keyValueTable(740, 80, [["Owner", "Platform team"], ["Runtime", "Node 18 or newer"]], { width: 320, title: "Service sheet" })}
`;

svg(content, { width: 1120, height: 320, title: "Shapes and tables" });
```

Every shape has one meaning: a parallelogram is data, a trapezoid is a manual step, a document is a document. Tables carry what a diagram cannot: a comparison matrix, a RACI matrix, a key-value sheet and a people roster. In JSON, every shape id is a node `type`, and `"type": "table"` renders a key-value sheet. See `examples/library-shapes.svg`, `examples/library-tables.svg` and `examples/flowchart-shapes.json`.

## Windows and terminals

```js
import { terminal, windowFrame, svg } from "./src/svg/index.js";

const shell = terminal(60, 60, 560, 230, {
  os: "macos",                      // or "windows"
  title: "zsh — project",
  typing: true,
  lines: [
    { banner: "BUILD" },
    { command: "npm run check" },
    { text: "✓ all checks passed", tone: "accent" },
  ],
});

svg(shell, { width: 680, height: 350, title: "Running the checks" });
```

`windowFrame()` draws macOS or Windows chrome around any content, and `terminal()` fills it with prompt lines. With `typing: true` each command types once and its output follows; a static renderer or a reduced-motion viewer shows the finished screen. Window buttons are grey with one lime detail, because red, yellow and green are not in the palette. In JSON use `"type": "terminal"` or `"type": "window"`. See `examples/library-windows.svg` and `examples/terminal-windows.json`.

## Palette

| Name | Token | Hex | Role |
|---|---|---|---|
| Carbon Black | `canvas` | `#101214` | main background |
| Graphite | `surface` | `#171A1C` | surfaces and panels |
| Dark Steel | `surfaceRaised` | `#252A2D` | grids and dividers |
| Technical Grey | `line` | `#62696D` | secondary lines |
| Silver | `lineStrong` | `#C7CCCE` | main outlines |
| Technical White | `text` | `#F3F5F5` | main text |
| Electric Lime | `accent` | `#B9F21D` | main accent |
| Lime Dark | `accentSecondary` | `#8DBB18` | secondary accent |

About 65% background, 20% white and grey, 8% dark grey and 7% lime. Lime must not dominate; white is for important information; grey draws structure; green marks actions, states, active connections and relevant data; no multicolour gradients. The status colours (`danger`, `warning`, `info`) and two derived tints are documented as extras outside this palette. See `examples/library-palette.svg` and the [colour reference](.agents/skills/greensystems/references/color-palette.md).

## Repository structure

```text
.agents/skills/                  Canonical agent skills:
  greensystems/                  design system and diagrams
  greensystems-interactive/      interactive diagrams and presentations
  greensystems-editor/           editor interfaces
.claude/skills/                  Claude Code mirrors
.opencode/skills/                OpenCode mirrors
assets/brand/                    Logo, mark, lockup, favicon, social preview
assets/css/tokens.css            CSS custom properties
assets/fonts/chakra-petch/       Display face (OFL 1.1)
assets/fonts/tektur/             Gallery hero title (OFL 1.1)
assets/fonts/lazenby-computer/   Tech face (CC BY-SA 4.0)
assets/fonts/local/              Local-only faces; ignored by git
assets/icons/                    163 SVGs, sprite and index.json
assets/tokens/tokens.json        Token source of truth
src/svg/components.js            Core primitives, palette, arrowheads, motion
src/svg/shapes.js                Extended shape catalogue
src/svg/tables.js                Matrix, RACI, key-value and roster tables
src/svg/windows.js               macOS and Windows frames, terminals
src/svg/fonts.js                 Font catalogue and licences
src/svg/icons.js                 Icon registry and renderers
src/svg/illustrations.js         Line illustrations: hardware, networks, energy, security, people, office apps
src/svg/charts.js                Statistical chart primitives
src/svg/org-chart.js             Organizational components
src/svg/flowchart.js             Flowchart and swimlane components
src/svg/architecture.js          Software architecture components
src/svg/dashboard.js             KPI and dashboard components
src/svg/brand.js                 Logo, mark and brand board (paths in src/svg/logo.js)
src/generator/render.js          HTML/SVG renderer and edge routing
src/generator/validate.js        Runtime spec validation
src/generator/fonts.js           Font embedding for the CLI and builders
src/generator/interactive.js     Interactive HTML export
src/generator/layout.js          Tidy tree layout for hierarchies
src/generator/mp4.js             MP4 writer for the frame-by-frame video export
src/generator/music.js           Background music tracks and the document's choice
src/interactive/music.js         Background music engine (composed in code, Web Audio)
src/interactive/                 Page runtime and styles of the interactive export
src/editor/model.js              Editing operations and undo history
editor/                          Reference diagram editor
schema/diagram.schema.json       JSON Schema for editor support
src/svg/index.js                 Unified public exports
examples/*.json                  Editable generator specs
examples/*.svg                   Generated showcases
gallery/                         Static overview and icon explorer
templates/                       Generator JSON templates
tests/                           Node built-in tests
tools/                           Build, validate, generate, serve, sync
docs/                            Installation, usage, icons, publishing, QA
```

## Design principles

- **Information first.** Every line means a relationship; every accent means emphasis.
- **One accent.** Electric lime marks the active path, the key value, or the selected node — not decoration.
- **Orthogonal by default.** Connectors leave and enter node boundaries at 90°.
- **Editable text.** Labels stay as text; no outlined type.
- **Honest charts.** Zero baselines for bars, labelled axes, stated units and samples.
- **Portable output.** Standalone SVG or HTML with embedded CSS and no external runtime.
- **Facts preserved.** Never invent relationships, ownership, metrics, or process steps.

## Typography and Chakra Petch

Display: **Chakra Petch**, self-hosted under the SIL Open Font License 1.1. Secondary display and interface: **Space Grotesk**. Body: **Inter**. Metadata: **IBM Plex Mono**.

Chakra Petch is an angular technical sans by Cadson Demak. The repository ships weights 500, 600 and 700 in `assets/fonts/chakra-petch/` with its `OFL.txt`, and `assets/css/tokens.css` loads them with `@font-face`. Showcase and brand SVGs embed the 600 cut so they stay branded when consumed as images; generated diagrams fall back to Space Grotesk or Arial unless you pass a `fontFace`. The gallery's Overview title uses **Tektur** (weights 600, 800 and 900, latin) from `assets/fonts/tektur/`, also under the SIL Open Font License 1.1. See the [font source](https://fonts.google.com/specimen/Chakra+Petch) and [typography guidance](.agents/skills/greensystems/references/typography.md).

### Lazenby Computer and local fonts

Tech face: **Lazenby Computer** by Andrew Young, a caps-only computer face with full Spanish coverage, self-hosted in `assets/fonts/lazenby-computer/` under **CC BY-SA 4.0**. Use it for window titles, terminal banners and HUD labels with `heading(x, y, label, { face: "tech" })`. A file that embeds it must credit the author; see [its licence note](assets/fonts/lazenby-computer/LICENSE.txt).

`src/svg/fonts.js` is the font catalogue: every face with its role, licence and character coverage. Choose a face per document with `svg(content, { fonts: { display: "lazenby-computer-smooth" } })` or `"fonts"` in a JSON spec.

Fonts that do not grant redistribution are **local-only**. Put the file in `assets/fonts/local/`, which git ignores, and the CLI embeds it in your own output with a warning. Three are registered: Terminator Real NFI, Tourner and Futuristic Armour. None of them has ñ or accented vowels, and none of them is in this repository. `npm run fonts:preview` writes a specimen of every face found on your machine to `dist/typography-local.html`. See [assets/fonts/local/README.md](assets/fonts/local/README.md).

Neurona, the commercial face that inspired the original direction, is not bundled or required.

## Use with an AI coding agent

Three skills are packaged in conventional project-level locations:

| Skill | Use it for |
|---|---|
| `greensystems` | diagrams, org charts, tables, windows, charts and the visual system |
| `greensystems-interactive` | interactive pages: details on hover, slides, presentation and export |
| `greensystems-editor` | building or extending editor-style interfaces for diagrams and org charts |

| Agent | Folder |
|---|---|
| Codex, Gemini CLI, Cursor, GitHub Copilot, Amp, goose, Windsurf, Kiro, Factory, Roo Code | `.agents/skills/<skill>/` (canonical) |
| Claude Code, Cline | `.claude/skills/<skill>/` |
| OpenCode | `.opencode/skills/<skill>/` |
| GitHub Copilot in VS Code | `.github/skills/<skill>/` |
| Claude.ai, ChatGPT, OpenAI API | upload `dist/skills/<skill>.zip` from `npm run pack:skills` |

Edit the canonical `.agents` copy and run `npm run sync:skills`. See [agent compatibility](docs/agent-compatibility.md) for sources and upload steps.

## Publishing

The repository includes CI, a GitHub Pages workflow, issue and PR templates, contribution guidance, and security policy. See [publishing](docs/publishing.md) for the checklist and Pages setup.

## License

[PolyForm Noncommercial 1.0.0](LICENSE): free for any noncommercial use; commercial use needs a licence from the author (ask in an [issue](https://github.com/matias14acevedo-svg/greensystems/issues)). The GreenSystems name and logo are not licensed with the code: see [TRADEMARKS.md](TRADEMARKS.md). Versions up to 2.0.0 (commit b09a799) were released under the MIT License, and copies obtained under it keep those terms. Chakra Petch is distributed under the SIL Open Font License 1.1; see [its license](assets/fonts/chakra-petch/OFL.txt). Tektur (© 2023 The Tektur Project Authors) is distributed under the SIL Open Font License 1.1; see [its license](assets/fonts/tektur/OFL.txt). Lazenby Computer is distributed under Creative Commons Attribution-ShareAlike 4.0; see [its licence note](assets/fonts/lazenby-computer/LICENSE.txt). Neurona and the local-only faces are not distributed here.
