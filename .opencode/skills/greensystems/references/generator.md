# Generator and JSON specification

The generator turns a small JSON document into a standalone SVG or HTML page. It is intentionally not a graph-layout engine: you specify coordinates, and it handles rendering, orthogonal routing, icons, and accessibility.

## CLI

```bash
npm run generate -- examples/flowchart-advanced.json
npm run generate -- examples/architecture-advanced.json --svg --out dist/architecture.svg
npm run generate -- examples/content-kit.json --svg --format all
```

- Default output: `dist/<name>.html`.
- `--svg`: render a standalone SVG document.
- `--interactive`: render one interactive HTML page, `dist/<name>.interactive.html`.
- `--format <id>`: fit the diagram into `1:1`, `16:9`, `9:16`, `3:4` or `4:5`; a comma list or `all` writes one file per format, `dist/<name>.9x16.svg` and so on. Applies to static SVG and HTML, not to `--interactive`.
- `--sheet <n>`: for a document with sheets, render only sheet `n` (from 1). Without it, `--svg` writes one file per sheet.
- `--out <path>`: explicit destination.
- The CLI validates the spec first. An invalid spec prints one line per problem with its path and exits with status 1.

## Top-level specification

```json
{
  "title": "Incident response",
  "description": "Alert to resolution with escalation.",
  "lang": "en",
  "width": 1100,
  "height": 620,
  "motion": "build",
  "fonts": { "display": "lazenby-computer-smooth" },
  "groups": [],
  "nodes": [],
  "edges": [],
  "annotations": [],
  "legend": {}
}
```

| Field | Type | Notes |
|---|---|---|
| `title` | string | required for a meaningful document |
| `description` | string | required for accessibility |
| `lang` | string | HTML language, default `en` |
| `width` / `height` | number | canvas and viewBox |
| `motion` | string or object | optional; `"build"` animates the whole diagram |
| `nodes` | array | required |
| `edges` | array | references node IDs |
| `groups` | array | dashed boundaries behind nodes |
| `annotations` | array | free text |
| `legend` | object | connector legend |

## Nodes

```json
{
  "id": "core",
  "label": "Core API",
  "subtitle": "Node.js",
  "type": "service",
  "x": 440,
  "y": 305,
  "width": 220,
  "height": 80,
  "accent": true,
  "icon": "box",
  "kind": "service",
  "technology": "Node.js",
  "status": "active",
  "tag": "v2"
}
```

- `id` must be unique and stable.
- `label` is visible text; it is escaped.
- `type`: `rect` (default), `decision`, `event`, `database`, `hexagon`, `service`, `person`, `metric`, `entity`, any shape id from the catalogue, `window`, `terminal`, `table`.
- `x` / `y` are the top-left corner.
- `width` / `height` default to 180 × 64.
- `accent` adds a lime border and inset bar.
- `icon` must be a name from `src/svg/icons.js`; the validator rejects unknown names.
- `fields` (entity nodes): each row is a name string or `{ name, type, key }`.
- `rows` (table nodes): `[key, value]` pairs or `{ key, value, accent }`.
- `os` (window and terminal nodes): `macos` or `windows`.
- `lines`, `typing`, `speed`, `prompt` (terminal nodes): see `references/windows.md`.
- `direction` (block-arrow nodes): `right`, `left`, `up`, `down`, `both`. `side` (bracket nodes): `left`, `right`.
- `animate`: `"reveal"` for a one-shot entrance; `delay` in seconds; `duration` (0.1 to 30 s) sets how long the entrance, or an illustration's tracing (`draw`), lasts.
- `grow: true` (chart, data-table, matrix, raci, roster and table nodes) builds the node in when it appears: bars grow one by one from the baseline, lines draw from left to right with each point appearing as the line reaches it, a donut sweeps its ring segment after segment, progress bars fill, and table rows (and a donut's legend) enter one by one. It starts 0.25 s after the node's own entrance (its `delay`, or its turn in a `motion` build), plays once and holds; reduced motion shows the finished chart. It plays in the browser, the interactive page, video and GIF, and with sound on it has its own sounds: a soft pop per bar, a sweep for a line, a ring or a progress bar, a soft tap per row.
- `textScale` (chart, data-table, matrix, raci, roster, table, window and terminal nodes): the size of their text as a factor of the designed sizes, 0.5 to 4 (1.5 = half again larger). Lines, rows and cells keep their place; a terminal lays its lines out again for the new size. Widen the node when larger text gets cut with an ellipsis.
- `status`: `active`, `warning`, `error` (service nodes).
- `kind`: `api`, `worker`, `gateway`, `queue`, `auth`, `cache`, `database`, `monitoring`, `service` (service icon defaults).

### Node types

| Type | Shape | Use |
|---|---|---|
| `rect` | rounded rectangle | processes, modules, generic nodes |
| `decision` | diamond | conditions and branches |
| `event` | circle | start/end/milestone |
| `database` | cylinder | data stores |
| `hexagon` | hexagon | external or specialized systems |
| `service` | card + icon + technology | architecture services |
| `person` | avatar/icon + name + role | people |
| `metric` | KPI card | dashboards |
| `entity` | table card with field rows | entity relationship diagrams |
| `parallelogram`, `trapezoid`, `manual-input`, `document`, `multi-document`, `subprocess`, `stadium`, `delay`, `off-page`, `merge`, `octagon`, `step`, `block-arrow` | flow shapes | flowcharts; meanings in `references/shapes-and-tables.md` |
| `cloud`, `queue`, `card` | system shapes | external networks, streams, records |
| `note`, `callout`, `bracket` | annotation shapes | caveats and spans; do not connect them |
| `actor` | stick figure | people outside the hierarchy |
| `window` | macOS or Windows frame | a screen; list it before the nodes inside it |
| `terminal` | window with prompt lines | commands and output, optionally typed |
| `table` | key-value sheet | properties of one node or service |
| `text` | text block | headlines and paragraphs with coloured words and appear animations; see Content nodes |
| `ellipse`, `circle`, `square`, `triangle`, `right-triangle`, `diamond`, `pentagon`, `star`, `cross`, `ring`, `semicircle`, `line-arrow` | geometry | plain shapes without a catalogue meaning |
| `icon` | registry icon | a tile, badge or plain glyph with a caption |
| `chart` | bar, line, area, donut, progress | small charts inside a layout |
| `data-table`, `matrix`, `raci` | grid tables | data, feature comparisons, responsibilities |
| `roster` | people list | a team with role, team, location and status |

Connectors end on the outline of slanted and curved shapes (`parallelogram`, `trapezoid`, `manual-input`, `document`, `step`, `merge`, `callout`), not on the bounding box.

### Entity nodes

```json
{
  "id": "order", "type": "entity", "label": "ORDER",
  "x": 480, "y": 170, "width": 300, "height": 250, "accent": true,
  "fields": [
    { "name": "id", "type": "uuid", "key": "PK" },
    { "name": "customer_id", "type": "uuid", "key": "FK" },
    "status"
  ]
}
```

- Rows are 18 px under a 34 px header; size the node as `height ≈ 46 + 18 × fields`. Rows that do not fit collapse into `+N more`.
- `key` is a short badge (`PK`, `FK`, `UK`); `type` is right-aligned metadata.
- Express cardinality on the edge: `"arrow": { "start": "bar", "end": "crowfoot" }` reads one-to-many. `circle` is zero or optional, `diamond` is composition.
- Never invent fields, keys or relationships; mark sample schemas as illustrative.

## Edges

```json
{
  "from": "core",
  "to": "db",
  "label": "SQL",
  "fromPort": "bottom",
  "toPort": "top",
  "accent": false,
  "dashed": false,
  "arrow": true,
  "animate": "flow",
  "points": [[485, 516], [485, 560], [225, 560], [225, 642]]
}
```

- `from` / `to` must reference known node IDs.
- `label` is placed on the longest segment with a canvas halo.
- `fromPort` / `toPort`: `auto` (default), `top`, `right`, `bottom`, `left`.
- `accent`: lime, 2 px.
- `dashed`: `5 5` dash.
- `arrow`: `true` (default triangle), `false` for undirected links, a shape string, `{ shape, at }`, or `{ start, end }` for different heads at each end.
- `animate`: `flow`, `draw`, `dash`, `node`, `pulse` or `travel`. Optional; see `connectors.md` for when motion is justified.
- `delay` / `duration`: seconds, for an animated edge.
- `textScale`: the label's size as a factor of 10 px, 0.5 to 4.
- `thickness`: line width in px, 0.5 to 12 (default 1.6, or 2 with `accent`). Arrowheads grow with lines thicker than 2 px (6 px: three times the usual size), and the label moves up to clear the line.
- `neon`: a glowing line. `true` glows in the accent; `"accent"`, `"accentSecondary"`, `"text"` or `"lineStrong"` picks the palette colour (it replaces `color`). The line, its arrowheads and its motion glow over a thin light core; the label stays sharp. Without `thickness` a neon line is 2.4 px. Use it for one or two lines that carry the main path, on dark canvases.
- `points`: explicit orthogonal polyline; bypasses routing.
- `color`: explicit CSS colour or token.

### Routing algorithm

1. Compare node-centre deltas.
2. Choose the dominant axis.
3. Select the matching port on each node.
4. Build a Z-route through the midpoint.
5. Draw the edge before nodes.

The route never enters a node interior. Use explicit ports when the automatic choice conflicts with reading order.

## Motion

```json
{ "motion": "build" }
{ "motion": { "preset": "build", "step": 0.5, "start": 0.2 } }
```

`build` reveals nodes level by level, starting from nodes with no incoming edges, and draws each edge after its source appears. `step` is the time between levels and `start` the initial delay, both in seconds.

- An edge with its own `animate` keeps that motion; `"animate": false` keeps it static.
- A node `delay` overrides its computed time.
- Without `motion`, the diagram is static unless a node or edge sets `animate`.
- The output is complete and correct with motion disabled; all motion stops under `prefers-reduced-motion`.

Use it for org charts, flows and architecture maps shown in a browser. Do not use it for entity relationship diagrams.

## Content nodes

Text, geometry, icons, charts and tables are nodes like any other: they take `x`, `y`, `width`, `height`, `reveal` and `delay`, can be connected, and are drawn only from the eight main colours. `examples/content-kit.json` uses every one of them.

### Text

| Field | Values | Default |
|---|---|---|
| `label` | the text; a line break starts a paragraph | — |
| `size` | font size in px | 18 |
| `weight` | 400, 500, 600, 700 | 500 |
| `font` | `display`, `sans`, `body`, `mono`, `tech`, `brand` (GreenSystems, the logo's letters), `brandOutline` (its outlined cut), or `file:Family name` for a typeface added from a file in the editor (letters, digits, spaces, `.`, `-`, `_`; it falls back to the body face where that file is not loaded) | `body` |
| `color` | palette id: `text`, `accent`, `accentSecondary`, `lineStrong`, `line`, `surfaceRaised`, `surface`, `canvas` | `text` |
| `align` / `valign` | `start`, `middle`, `end` / `top`, `middle`, `bottom` | `start` / `top` |
| `lineHeight` | multiple of the size | 1.3 |
| `tracking` | letter spacing in em | 0 |
| `uppercase` | boolean | false |
| `marks` | colour and weight per word or sentence | — |
| `textMotion` | how the text appears | — |

Wrapping uses the same width estimate as the rest of the library; check long headlines at the real size.

**Marks.** Each mark sets `color` and/or `weight` on what it addresses. Later marks win.

```json
"marks": [
  { "unit": "sentence", "index": 1, "color": "lineStrong" },
  { "match": "zero downtime", "color": "accent", "weight": 700 },
  { "unit": "word", "index": 0, "weight": 700 }
]
```

Words are counted from 0 across the whole text, ignoring spaces and line breaks. A sentence ends after `.`, `!`, `?` or `…` and at every line break. `match` finds a word or phrase ignoring case and surrounding punctuation, everywhere it occurs.

**Appearing text.**

```json
"textMotion": { "by": "word", "effect": "rise", "step": 0.12, "delay": 0.2, "duration": 0.6 }
```

| Field | Values | Default |
|---|---|---|
| `by` | `word`, `sentence`, `line`, `letter` | required |
| `effect` | `fade` (each unit fades in), `rise` (lines lift into place), `ink` (each unit turns from grey to its colour), `type` (each unit appears at once), `scramble` (letters flicker through random characters in the accent, then settle), `mask` (moving bands of accent, white and dark lime inside the letters; the block rises in once and the colours keep flowing), `marquee` (the whole text on one line runs across its box without stopping), `weight` (each unit fades in and swells bold, then settles; it swells under the pointer where the SVG is inline), `split` (each letter flies in from its own place and assembles the text) | `type` by letter, otherwise `fade` |
| `step` | seconds between units | word 0.12, sentence 0.7, line 0.4, letter 0.035 |
| `delay` | seconds before the first unit, added to the node `delay` and the build time | 0 |
| `duration` | seconds per unit | fade 0.5, rise 0.6, ink 0.8, type 0.01 |

- `step` does not apply to `mask` and `marquee`. For a `marquee`, `duration` is the seconds of one pass; without it the text runs at a steady speed for its length. `scramble` and `split` draw one layer per letter and fall back to `type` (by letter) or `fade` past 400 letters: keep them for titles. Still images (PNG, PDF, the editor canvas) show the final text without effects.

`"textMotion": "word"` is short for `{ "by": "word" }`. The animation plays once and holds; under `prefers-reduced-motion` the complete text shows at once. The animation CSS is added to the SVG only when a text uses it.

### Geometry

`ellipse`, `circle`, `square`, `triangle`, `right-triangle`, `diamond`, `pentagon`, `star`, `cross`, `ring`, `semicircle` and `line-arrow`. They are plain shapes without a catalogue meaning; use the flow shapes when a shape must mean something. `circle` and `square` stay regular inside their box. `line-arrow` takes `direction`: `right`, `left`, `up`, `down` or `both`. Connectors end on the outline of the shape.

### Icons

`{ "type": "icon", "icon": "cloud", "label": "Cloud", "variant": "tile", "caption": true }`. `variant` is `tile` (default), `badge` or `plain`; `caption: true` prints the label under the icon, otherwise the label is only the accessible name. `icon` is required and must be in the registry.

### Charts

| `chart` | `values` | Notes |
|---|---|---|
| `bar` | numbers, or one array per series | starts at zero |
| `line`, `area` | numbers, or one array per series | `max` fixes the scale |
| `donut` | numbers | legend with percentages; `center` sets the middle label |
| `progress` | numbers, one bar each | `max` is 100 unless set |

`labels` names the categories. Label units in the node `label` or `subtitle`, and mark sample data as illustrative.

### Tables

| Type | `columns` | `data` |
|---|---|---|
| `data-table` | header cells | rows of strings, numbers or booleans |
| `matrix` | the first cell is the corner, then the column names | each row starts with its name; `yes`/`sí`/`✓` → filled, `no`/`-` → empty, `partial`/`parcial`/`~` → half |
| `raci` | the first cell is the corner, then the people or roles | R, A, C, I letters; `legend: true` adds the key |

`columns` needs at least two entries. `highlight` (0-based) stresses one data row.

`roster` takes `people`: `{ "name", "role", "team", "location", "status": "active" | "away", "lead": true }`. `name` is required; a column shows only when some person has it.

## Formats

| Format | Size | For |
|---|---|---|
| `1:1` | 1080 × 1080 | square posts |
| `16:9` | 1920 × 1080 | slides, video, screens |
| `9:16` | 1080 × 1920 | stories and vertical video |
| `3:4` | 1080 × 1440 | portrait posts and documents |
| `4:5` | 1080 × 1350 | portrait feed posts |

The whole canvas is scaled to fit, centred, never stretched, with a margin of 4 % of the shorter side; the background fills the frame. The spec keeps its own size, so one spec yields every format. A layout composed for 16:9 becomes small in 9:16: compose for the narrowest format you will publish.

## Custom palette

`theme` gives one diagram its own colours, for example a client's brand. It holds new `#RRGGBB` values for the palette colours: `canvas`, `surface`, `surfaceRaised`, `line`, `lineStrong`, `text`, `accent`, `accentSecondary`, and optionally `textMuted`; `mode` (`dark` or `light`) is a note for editors. Every component paints with the palette's CSS variables, so shapes, connectors, arrowheads, text, icons, charts and tables all follow. The rule is keyed to that SVG, so other drawings on the same page keep their colours. In a document with sheets, `theme` is shared by every sheet.

```js
import { extractPalette, harmonize } from "../src/svg/theme.js";

const colours = extractPalette(imageData.data);        // main colours of an image, most common first
const theme = harmonize(colours, { mode: "dark" });   // full palette; accents kept readable
renderDiagram({ ...spec, theme });
```

`themePresets` holds ready-made palettes with a dark and a light version that keep their colours exact (`blue-gold`: #0A327A and #EAB424); `presetOf(theme)` tells which one a theme is.

`harmonize` takes the most common colour with a hue as the accent (or `accent` / `secondary` you choose), tints the neutrals with that hue, and lightens or darkens each accent until it reaches 4.5:1 (accent) and 3:1 (second accent) against the background. Keep the main palette as the default; use `theme` only when the user asks for other colours.

## Illustration nodes

`"type": "illustration"` draws a line illustration, larger and more detailed than an icon: white outline, silver detail and one lime accent. `art` is one of `monitor`, `pc-tower`, `laptop`, `laptop-slim`, `smartphone`, `phone-island`, `phone-punch`, `tablet-slim` (iPad-like), `tablet-punch` (Android), `keyboard`, `mouse` (computers); `cpu`, `cpu-square`, `gpu`, `gpu-dual`, `ram`, `motherboard`, `hdd`, `ssd`, `nvme`, `psu`, `fan` (components); `router`, `server-rack`, `satellite-dish`, `satellite`, `satellite-panel`, `dish-kickstand`, `router-wedge`, `router-ring`, `dish-cable`, `phone-alignment`, `phone-wifi`, `dish-setup`, `router-enterprise`, `access-point`, `poe-injector`, `switch-5`, `switch-8`, `switch-poe-8`, `switch-16`, `switch-24`, `rj45`, `patch-cable`, `wall-jack` (network and space); `building`, `datacenter`, `sun`, `solar-panel`, `plug`, `outlet`, `energy`, `battery`, `moon`, `light-bulb`, `light-bulb-burnt`, `phone-charger`, `ups`, `power-tower` (buildings and energy); `virus`, `antivirus`, `bug`, `error`, `warning`, `no-connection`, `cable-unplugged`, `fire`, `firewall`, `phishing` (security and errors); `server-tower`, `server-blade`, `server-cloud`, `database`, `database-cluster`, `database-backup`, `data-table`, `code-file`, `code-editor`, `terminal`, `code-branch`, `api` (servers, data and code); `person`, `team`, `support-agent`, `person-laptop`, `photographer` (people); `picture`, `photo-stack`, `video-player`, `film-strip`, `camera`, `video-camera`, `music`, `mp3-file`, `mp4-file`, `headphones`, `cd-disc`, `usb-drive` (photos, video and music); `screwdriver`, `electric-screwdriver`, `toolbox`, `checklist`, `tools`, `safety-helmet`, `electric-car`, `electric-pickup` (tools and vehicles); `doc-app`, `sheet-app`, `slides-app`, `mail-app`, `meeting-app`, `cloud-drive`, `intranet-app`, `notebook-app`, `database-app`, `form-app`, `board-app`, `todo-app`, `dashboard-app`, `flow-app`, `diagram-app`, `gantt-app`, `booking-app`, `video-app`, `whiteboard-app`, `assistant-app`, `device-app`, `identity-app`, `app-builder`, `office-suite` (office apps: an application window for each kind of work, with no product logo); `tile-docs`, `tile-sheets`, `tile-slides`, `tile-mail`, `tile-chat`, `tile-cloud`, `tile-sites`, `tile-notes`, `tile-planner`, `tile-forms`, `tile-reports`, `tile-flows`, `tile-security`, `tile-assistant`, `tile-calendar`, `tile-tasks`, `tile-whiteboard`, `tile-video`, `tile-devices`, `tile-browser` (tiles: square app icons for a launcher or a grid of tools, no product logo). The drawing keeps its proportions inside the box. `subtitle` is written on the drawing where it has room on `monitor` (screen), `pc-tower`, `laptop` and `laptop-slim` (screen), `smartphone`, `cpu` and `cpu-square` (lid), `gpu` and `gpu-dual`, `ram`, `motherboard` (socket), `ssd`, `nvme`, `router`, `satellite-dish`, `battery`, `router-enterprise` (front panel), `router-wedge`, `dish-cable` and `phone-wifi` (label), the switches (left panel), `rj45` (boot), `wall-jack` (label), `error` (message), `person` and `support-agent` (chest), `server-tower` (vents), `database` (middle band), `code-file`, `mp3-file` and `mp4-file` (tag: the language or format, PY, SQL, MP3), `terminal` (command), `photo-stack` (caption), `usb-drive` (body), `phone-island` and `phone-punch` (screen) and every office app (title bar, for the app's name); the drawing's decoration there (grid, windows, app icons, cells) gives way to the text, `caption` puts the label under it, `accent` draws the outline in lime, and `draw: true` traces the lines when it appears (once; reduced motion shows the finished drawing). `live: true` keeps the moving parts going in a loop: fans and disks turn, lights and pixels blink, signals and accents pulse, the satellite floats, the battery charges, the virus and the settings gear turn, people blink, the bug wiggles and the antivirus scans. Loops stop under reduced motion, in the editor while you edit (they play with Play), and in a presentation with `presentation.animate: false` or the `A` key. `ports` lights chosen RJ45 ports on `switch-5`, `switch-8`, `switch-poe-8`, `switch-16`, `switch-24`, `router-enterprise`, `router-wedge` (the satellite router: 1 dish port, 2 and 3 LAN, 4 power), `poe-injector` and `wall-jack`, to show where to connect: a list of port numbers, for example `"ports": [1, 14]`. Two-row switches count like a rack switch, odd ports on top and even below. The chosen ports turn lime and blink with `live`; the other ports dim and stop blinking. There are no brand logos: write the make, model or app name as text, for example `"subtitle": "RTX 4090"` or `"subtitle": "Excel"` on `sheet-app`.

## Image nodes

`"type": "image"` places a picture: `src` is a base64 `data:image/…` URI (PNG, JPEG, GIF, WebP or SVG) or an `https` link, `label` is its alternative text, `fit` is `contain` (default, whole image) or `cover` (fills the box and crops), and `border` draws a frame. Any other source draws an empty dashed frame. Embed data URIs when the file must work offline or be exported to PNG; an outside link may not load or may block PNG export.

## Documents with sheets

A document can hold several independent sheets, each with its own canvas, size, content, build animation and slides. Shared fields stay at the top level; everything else goes in `pages`:

```json
{
  "title": "Release review",
  "lang": "en",
  "presentation": { "loop": false },
  "pages": [
    { "name": "Cover", "width": 1280, "height": 720, "nodes": [] },
    { "name": "Flow", "width": 1280, "height": 720, "motion": "build", "nodes": [], "edges": [], "slides": [] }
  ]
}
```

| Level | Fields |
|---|---|
| Document | `title`, `description`, `lang`, `fonts`, `presentation`, `sound`, `pages` |
| Sheet | `name`, `width`, `height`, `background`, `motion`, `videoDuration`, `nodes`, `edges`, `groups`, `annotations`, `legend`, `slides` |

- `videoDuration` (1 to 120 s) fixes how long the editor's video and GIF export of that sheet last; without it the length follows the animations (3 to 60 s).
- Use `pages` or top-level `nodes`, never both. A shared field on a sheet, or a sheet field on the document, is a validation error. Errors carry the sheet: `pages[1].nodes[0].label: is required`.
- Node ids only need to be unique within their sheet; edges and slide focus refer to the same sheet.
- `pageSpec(doc, index)` from `src/generator/pages.js` gives one sheet as an ordinary specification: render, validate or export it like any spec.
- `renderDiagram(doc)` and the default HTML output show every sheet on one canvas, one under another, each framed and named.
- `npm run generate -- doc.json --svg` writes one file per sheet (`dist/doc.p1.svg`, `doc.p2.svg`…); `--sheet 2` writes only that sheet; `--format` applies to each.
- `--interactive` presents the sheets in order. A sheet without slides gets one slide that frames it; a sheet's own slides keep their focus and zoom within that sheet. `examples/sheets-deck.json` has three sheets.

## Sheet background

`background` on a sheet (or a one-sheet specification) sets what is behind the drawing:

| Value | Background |
|---|---|
| `"solid"` (default) | The palette's canvas colour. |
| `"none"` | Transparent: SVG and PNG stay see-through, to place over other designs. Video, GIF and PDF have no transparency and fill the canvas colour. |
| `"dots"` | A dot every 24 px. |
| `"grid"` | Fine lines every 16 px and a stronger line every five. |
| `"coordinates"` | The grid with its axes drawn and every fifth line numbered along the top and left edges, in sheet units (the same `x` and `y` the nodes use). |

`{ "pattern": "dots", "size": 40 }` sets the spacing (8 to 200 px). Patterns use the palette's line colours, so they follow a custom `theme`. Inside an export `format` the pattern covers the sheet and the margins keep the canvas colour. In a document with `pages` each sheet has its own background.

## Motion sounds

`"sound": true` on the document (or `"sound": { "volume": 0.5 }`, 0 to 1, default 0.7) adds short sounds, made in code with Web Audio (no audio files), when things appear. Off by default. `"enabled": false` keeps the volume and mutes.

`"style"` gives the sounds a character; the moments stay the same: `{ "style": "cheerful", "volume": 0.6 }`.

| `style` | Sounds like | Typing | Fits |
|---|---|---|---|
| `technical` (default) | Clean synthesized blips and sweeps | yes | Systems, networks, terminals, technical diagrams |
| `serious` | Low, muted thuds, a dark air and a deep bell | yes | Reports, incidents, security, formal announcements |
| `corporate` | Soft marimba notes and light chimes | yes | Company presentations, processes, onboarding |
| `cheerful` | Bubbly pops, notes that climb, a glockenspiel | yes | Celebrations, launches, training, social posts |
| `minimal` | Short, quiet sine taps, barely there | no | Clean layouts, dashboards, long presentations |
| `calm` | Slow, airy notes and warm pads | no | Wellbeing, health, guides, reassuring messages |
| `cinematic` | Impacts, risers and low booms, like a trailer | no | Openings, reveals, big launches |
| `elegant` | Bells and soft piano-like notes | no | Institutional messages, awards, invitations |
| `retro` | Square-wave blips like an old 8-bit console | yes | Games, nostalgia, playful technical posts |
| `futuristic` | Chirps, laser glides and warbling drones | yes | Innovation, AI, data, science fiction |
| `interface` | Soft app clicks, notification blips and confirmation tones | yes | Product demos, tutorials, apps and screens |
| `glass` | Crystal clinks, glassy chimes and shimmering sweeps | yes | Clean modern brands, premium products, design showcases |
| `wood` | Wooden knocks, kalimba notes and a shaker | yes | Nature, sustainability, education, community |
| `water` | Droplets, bubbles and soft liquid swirls | no | Wellbeing, health, environment, calm messages |
| `industrial` | Metallic clanks, hydraulic hisses and machine motors | yes | Construction, engineering, manufacturing, logistics, safety |
| `typewriter` | Typewriter keys, a carriage return and its bell, paper | yes | Documents, news, letters, stories, editorial posts |
| `alert` | Sharp beeps, siren sweeps and warning tones | yes | Incidents, outages, security alerts, urgent notices |
| `space` | Sonar pings with echoes, wide drones and slow shimmers | no | Science, space, data, vision and mission statements |
| `cartoon` | Boings, slide whistles, squeaks and pops | no | Kids, games, humour, playful informal posts |
| `lofi` | Muffled keys, warm detuned notes and vinyl crackle | no | Study, relaxed explainers, culture, informal stories |

Typing is the `tick` of letters typed one by one and of terminal lines. Styles marked "no" leave it silent; `"typing": false` silences it in any style and `"typing": true` brings it back in any style: `{ "style": "elegant", "typing": true }`.

| What appears | Sound |
|---|---|
| A node or element revealing (`animate: "reveal"`, `motion: "build"`) | `pop` |
| Letters typed (`type`, `scramble`), terminal lines with `typing` | `tick` per letter |
| Words or sentences fading or inking in | `soft` |
| Text that rises, splits or slides (`rise`, `mask`, `split`, `marquee`) | `whoosh` |
| Text that swells (`weight`) | `pulse` |
| A connector drawing its line / starting a loop / glowing (`neon`) | `sweep` / `zip` / `hum` |
| A chart or table building in (`grow`): a bar / a line, ring or progress bar / a row | `pop` / `sweep` / `soft` |
| An illustration tracing its lines (`draw`) / lighting its accent fills | `trace` / `spark` |
| Lights and ports starting to blink / fans and parts starting to move (`live`) | `beep` / `whirr` |

- `"sound": false` on a node or edge keeps that element silent.
- The timing comes from the rendered animation itself (`soundTimeline(spec)` in `src/generator/sound.js`), so sound and picture stay together; static elements make no sound.
- Sounds play in the editor's Play and in the video export (as the file's audio track), and in the interactive page and presentation after the reader turns them on (button or `S`; browsers only play sound after a click). SVG, PNG, GIF and PDF are silent.
- `sound` is a document field: in a document with `pages` it lives at the top level.

## Background music

`"music": "piano"` on the document (or `"music": { "track": "piano", "volume": 0.4 }`, 0 to 1, default 0.4) plays a background track under the motion sounds. Off by default; `"enabled": false` keeps the choice and mutes. Every track is an original loop composed in code with Web Audio (`src/interactive/music.js`): a chord progression, a tempo and synthesized instruments, with variations from a fixed seed, so it sounds the same every time. No audio files and no recordings, so nothing to license.

| Track | Tempo | Character | Fits |
| --- | --- | --- | --- |
| `slow` | 66 | warm pads, a soft bass and a few bells | guides, wellbeing, long presentations |
| `retro` | 140 | 8-bit: square-wave arpeggios and a chiptune melody | games, nostalgia, playful posts |
| `cheerful` | 118 | bouncy bass, offbeat plucks, claps, glockenspiel | launches, celebrations, good news |
| `sad` | 68 | slow minor piano arpeggios over a string pad | farewells, remembrance, sensitive news |
| `tutorial` | 96 | light electric piano and a soft beat, stays in the background | how-tos, onboarding, demos |
| `news` | 112 | urgent pulses, timpani hits and brass stabs | announcements, bulletins, incidents |
| `piano` | 80 | solo piano: broken chords and a simple melody | institutional messages, stories |
| `electronic` | 112 | pumping synth pad, arpeggio, steady beat | technology, innovation, product videos |
| `techno` | 128 | four-on-the-floor kick, open hats, a squelchy synth line | energetic reels, events, countdowns |
| `corporate` | 104 | an upbeat piano riff, a warm pad, claps and a light shaker | company presentations, results, onboarding |
| `inspiring` | 110 | a piano arpeggio joined by strings and a beat that build over eight bars | achievements, vision, campaigns, thank-you videos |
| `ambient` | 60 | slow evolving pads and long-ringing bells, no beat | waiting screens, wellbeing, long presentations |
| `lofi` | 82 | a dusty swung beat, jazzy seventh chords and vinyl crackle | study, relaxed explainers, informal videos |
| `jazz` | 120 | a swing ride, a walking bass and soft piano chords | events, culture, relaxed institutional videos |
| `hiphop` | 90 | a boom-bap beat, a deep bass and a moody keys loop | youth, urban and energetic social posts |
| `tropical` | 96 | a dembow beat, marimba chords and a bright synth hook | summer, parties, Latin social posts |
| `epic` | 90 | a string ostinato, big drums, a brass-like swell and cymbal risers | openings, big announcements, milestones |
| `suspense` | 90 | a low drone, a ticking clock, a heartbeat and tense high notes | security alerts, phishing warnings, countdowns |

- The tracks are levelled to the same loudness; it fades in, and fades out at the end of a video or of Play.
- It plays in the editor's Play, in the video, Reels and Story exports (mixed with the motion sounds into the audio track), and in the interactive page and presentation after the reader turns sound on (button or `S`), looping across slides. SVG, PNG, GIF and PDF are silent.
- `music` is a document field: in a document with `pages` it lives at the top level, and every sheet's video has it.
- **Your own music**: `"music": "file:Name"` (or `{ "track": "file:Name", "volume": 0.4 }`) names an audio file the user uploaded in the editor (MP3, M4A, AAC, WAV, OGG, Opus, FLAC or WebM, up to 40 MB). The file stays in that browser (IndexedDB), never on a server; the editor's Play, video, Reels, Story, HTML export and Preview carry its sound, looped with a fade in and out, at half the level of a built-in track for the same volume. The CLI and other browsers have no file, so there the document is silent. Use only music you have the rights to.

## Groups

```json
{ "x": 60, "y": 190, "width": 1160, "height": 150,
  "label": "APPLICATION SERVICES", "accent": true }
```

Groups render as dashed boundaries with a label tab. They sit behind edges and nodes. Do not nest groups more than one level.

## Annotations and legends

```json
"annotations": [
  { "x": 72, "y": 760, "text": "Values are illustrative.",
    "size": 10, "mono": true, "accent": false }
],
"legend": {
  "x": 72,
  "y": 760,
  "direction": "horizontal",
  "items": [
    { "label": "PRIMARY PATH", "color": "var(--dt-accent)" },
    { "label": "ASYNC", "color": "var(--dt-line)", "dash": "5 5" }
  ]
}
```

## Interactive fields

Optional, read by `--interactive` and ignored by the static outputs. The `greensystems-interactive` skill has the writing and presentation rules.

| Field | On | Meaning |
|---|---|---|
| `info` | node, edge, group | text shown on hover and in the details panel |
| `details` | node | facts as `[key, value]` pairs or `{ key, value }` objects |
| `href` | node | link in the panel; must start with `http:`, `https:`, `mailto:` or `#` |
| `slides` | diagram | `{ title, notes, focus }`; `title` is required, `focus` lists existing node ids |
| `presentation` | diagram | `{ progressive, loop, autoplay, animate }`; `autoplay` is seconds per slide, 2 or more; `animate: false` presents without motion |
| `theme` | diagram | custom palette for this diagram (see Custom palette) |

`layoutTree(spec)` in `src/generator/layout.js` is the one layout helper: it reads the edges as parent-to-child links and returns the specification with a centred top-down tree. Call it on purpose, for hierarchies; the generator never moves nodes on its own.

## Validation

`validateSpec(spec)` in `src/generator/validate.js` returns `{ ok, errors }`; each error names the path of the problem. It checks:

- a non-empty title and a non-empty `nodes[]`;
- unique node IDs and required labels;
- known values for `type`, `kind`, `status`, ports, anchors and `animate`;
- icon names that exist in the registry;
- every edge references known nodes;
- valid `arrow` forms, `points`, `fields`, groups, annotations and legend;
- interactive fields: `info`, `details`, `href`, `slides` (title and known focus ids) and `presentation`.

The CLI runs it before rendering. `npm run validate` runs it on every example, renders each spec, and confirms all showcases exist and are valid SVG.

Add `"$schema": "../schema/diagram.schema.json"` to a spec for editor completion. The schema mirrors the runtime rules but cannot check cross-references such as duplicate IDs or unknown edge targets; always run the validator.

## Programmatic API

```js
import { renderDiagram, renderHtml, routeEdge } from "../src/generator/render.js";
import { validateSpec } from "../src/generator/validate.js";

const { ok, errors } = validateSpec(spec);
const svg = renderDiagram(spec);
const html = renderHtml(spec);
const story = renderDiagram(spec, { format: "9:16" }); // also renderHtml(spec, { format })
const points = routeEdge(fromNode, toNode, { fromPort: "right", toPort: "left" });
```

## Fonts

`fonts` chooses a catalogue face per role: `display`, `tech`, `sans`, `body`, `mono`, `brand`, `brandOutline`. Ids come from `src/svg/fonts.js`: `greensystems`, `greensystems-outline`, `chakra-petch`, `lazenby-computer-smooth`, `lazenby-computer-liquid`, and the local-only `terminator-real-nfi`, `tourner`, `futuristic-armour`.

- The CLI embeds Chakra Petch, every face the spec asks for, and the face of each role the diagram uses: the tech face, GreenSystems for `brand` text, GreenSystems Outline for `brandOutline` text.
- A local-only face is embedded only if its file is in `assets/fonts/local/`. The CLI then warns that the output contains a font that must not be redistributed. If the file is missing it warns and falls back.
- The three local faces have no ñ or accented vowels. The CLI warns when the title needs them.
- `renderDiagram(spec)` alone embeds nothing; pass `{ fontFace: embedFonts(ids).css }` from `src/generator/fonts.js`.

## Limits

- No automatic layout, collision detection, or text measurement.
- Icons must be in the registry.
- The renderer is lenient (it skips edges to unknown nodes); validate specs before rendering.
- Text wrapping uses an approximate character budget; verify long labels and headlines.
- Formats scale the whole canvas; they do not re-flow the layout.
- The generator does not fetch fonts or external assets.
- HTML output embeds all CSS and SVG; it does not autoload images.

## Extending

To add a node type:

1. Add a renderer in `src/generator/render.js` (`nodeMarkup`).
2. Reuse a primitive from `src/svg/`.
3. Add the type to `nodeTypes` in `src/generator/validate.js` and to `schema/diagram.schema.json`.
4. Add a test to `tests/components.test.js` or `tests/catalog.test.js`.
5. Document it here and in `docs/generator.md`.
6. Run `npm run check`.
