# Generator

The generator renders a JSON specification to a standalone SVG or HTML page. It is a renderer, not a layout engine: you choose coordinates, and it handles shapes, icons, orthogonal routing, text wrapping, and accessibility.

## CLI

```bash
npm run generate -- examples/flowchart-advanced.json
npm run generate -- examples/architecture-advanced.json --svg --out dist/architecture.svg
npm run generate -- examples/content-kit.json --svg --format all
```

| Flag | Meaning |
|---|---|
| positional path | JSON specification (required) |
| `--svg` | output SVG instead of HTML |
| `--interactive` | output one interactive HTML page: hover details, search, zoom, slides and exports |
| `--format <id>` | fit into `1:1` (1080×1080), `16:9` (1920×1080), `9:16` (1080×1920), `3:4` (1080×1440) or `4:5` (1080×1350); a comma list or `all` writes `dist/<name>.<1x1>.svg` and so on. Static SVG and HTML only |
| `--sheet <n>` | for a document with sheets, only sheet `n` (from 1). Without it, `--svg` writes one file per sheet |
| `--out <path>` | explicit output path |

Defaults: HTML output, `dist/<name>.html`. With `--interactive`, `dist/<name>.interactive.html`.

The CLI validates the specification before rendering. An invalid spec prints one line per problem, with its path (`nodes[2].icon: unknown icon "databse"`), and exits with status 1 without writing a file.

## Specification

```json
{
  "title": "Incident response",
  "description": "Alert to resolution with escalation.",
  "lang": "en",
  "width": 1100,
  "height": 620,
  "motion": "build",
  "groups": [],
  "nodes": [],
  "edges": [],
  "annotations": [],
  "legend": {}
}
```

| Field | Required | Notes |
|---|---|---|
| `title` | yes | used in `<title>` and HTML `<h1>` |
| `description` | recommended | accessible description |
| `lang` | no | HTML language, default `en` |
| `width` / `height` | no | default 1100 × 680 |
| `motion` | no | `"build"` or `{ preset, step, start }`; animates the whole diagram |
| `fonts` | no | `{ display, tech, sans, body, mono, brand, brandOutline }` with font ids; see [Typography](#typography) |
| `nodes` | yes | array of node objects |
| `edges` | no | array of edge objects |
| `groups` | no | dashed boundaries |
| `annotations` | no | free text labels |
| `legend` | no | connector legend |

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

| Field | Default | Notes |
|---|---|---|
| `id` | — | required, unique |
| `label` | — | required, escaped |
| `subtitle` | null | secondary line |
| `type` | `rect` | `rect`, `decision`, `event`, `database`, `hexagon`, `service`, `person`, `metric`, `entity`, a shape id, `window`, `terminal`, `table` |
| `x` / `y` | 0 | top-left corner |
| `width` / `height` | 180 / 64 | minimum 24 |
| `accent` | false | lime border + inset bar |
| `icon` | null | must exist in `src/svg/icons.js` |
| `kind` | `service` | service icon default: `api`, `worker`, `gateway`, `queue`, `auth`, `cache`, `database`, `monitoring`, `service` |
| `technology` | null | service card metadata |
| `status` | null | `active`, `warning`, `error` |
| `tag` | null | small top-right label |
| `fields` | `[]` | `entity` rows: a name string or `{ name, type, key }` |
| `rows` | `[]` | `table` rows: `[key, value]` or `{ key, value, accent }` |
| `os` | `macos` | `window` and `terminal` chrome: `macos` or `windows` |
| `lines` | `[]` | `terminal` lines: a string, `{ text, tone }`, `{ command, prompt }` or `{ banner }` |
| `typing` | false | `terminal`: type each command once |
| `speed` | 22 | `terminal`: characters per second |
| `prompt` | `$` or `>` | `terminal`: default prompt text |
| `direction` | `right` | `block-arrow`: `right`, `left`, `up`, `down`, `both` |
| `side` | `left` | `bracket`: `left` or `right` |
| `animate` | null | `reveal` for a one-shot entrance |
| `delay` | 0 | seconds before the entrance; overrides the build sequence |

### Types

- **rect** — rounded rectangle. The default for modules, steps, and generic entities.
- **decision** — diamond. Label wraps inside the diamond.
- **event** — circle. Use for start/end/milestones.
- **database** — cylinder. Use for persistent state.
- **hexagon** — specialized or external system.
- **service** — card with an icon tile, name, technology, optional status dot.
- **person** — avatar or icon tile, name, role, optional status.
- **metric** — KPI card with value, unit, delta.
- **entity** — table card with a header and one row per field. Use for entity relationship diagrams.
- **shapes** — `parallelogram`, `trapezoid`, `manual-input`, `document`, `multi-document`, `subprocess`, `stadium`, `delay`, `off-page`, `merge`, `octagon`, `step`, `block-arrow`, `cloud`, `queue`, `card`, `note`, `callout`, `bracket` and `actor`. Each has one meaning; see the [component library](svg-component-library.md#shapes--shapesjs). Edges end on the outline of slanted and curved shapes.
- **window** — a macOS or Windows frame. `label` is the title and `subtitle` a centred caption. List it before the nodes drawn inside it.
- **terminal** — a window with prompt lines. `label` is the title.
- **table** — a key-value sheet. `label` is the title; size it as `height ≈ 34 + 28 × rows`.
- **text** — a text block with colour and weight per word or sentence (`marks`) and an optional appear animation (`textMotion`: by word, sentence, line or letter; fade, rise, ink or type).
- **geometry** — `ellipse`, `circle`, `square`, `triangle`, `right-triangle`, `diamond`, `pentagon`, `star`, `cross`, `ring`, `semicircle` and `line-arrow` (with `direction`). Plain shapes without a catalogue meaning.
- **icon** — one registry icon as a `tile`, `badge` or `plain` glyph; `caption: true` prints the label.
- **chart** — `bar`, `line`, `area`, `donut` or `progress` from `values`, `labels`, `max` and `center`.

`grow: true` (chart, data-table, matrix, raci, roster and table nodes) builds the node in when it appears: bars grow one by one from the baseline, lines draw from left to right with each point appearing as the line reaches it, a donut sweeps its ring segment after segment, progress bars fill, and table rows (and a donut's legend) enter one by one. It starts 0.25 s after the node's own entrance (its `delay`, or its turn in a `motion` build), plays once and holds; reduced motion shows the finished chart. It plays in the browser, the interactive page, video and GIF, and with sound on it has its own sounds: a soft pop per bar, a sweep for a line, a ring or a progress bar, a soft tap per row.

- **data-table**, **matrix**, **raci** — grid tables from `columns` and `data`; `highlight` stresses a row; `legend` adds the RACI key.
- **roster** — a team from `people` (`name`, `role`, `team`, `location`, `status`, `lead`).

Every field, with defaults and examples, is in the skill reference [`generator.md`](../.agents/skills/greensystems/references/generator.md#content-nodes). `examples/content-kit.json` uses each content node.

### Windows and terminals

```json
{
  "id": "build",
  "type": "terminal",
  "os": "macos",
  "label": "zsh — project",
  "typing": true,
  "x": 60, "y": 120, "width": 520, "height": 230,
  "lines": [
    { "banner": "BUILD" },
    { "command": "npm run build" },
    { "text": "✓ built 24 assets", "tone": "accent" }
  ]
}
```

Tones are `output`, `strong`, `muted` and `accent`. With `"typing": true` each command types once and its output follows; with `"motion": "build"` the typing starts 0.4 s after the node is revealed. A terminal that has more lines than rows keeps the latest ones. See `examples/terminal-windows.json` and `examples/flowchart-shapes.json`.

### Entity relationship diagrams

An `entity` node lists its `fields` under a header. Each field is a name, or an object with an optional `type` and a `key` badge such as `PK` or `FK`:

```json
{
  "id": "order",
  "type": "entity",
  "label": "ORDER",
  "x": 480,
  "y": 170,
  "width": 300,
  "height": 250,
  "accent": true,
  "fields": [
    { "name": "id", "type": "uuid", "key": "PK" },
    { "name": "customer_id", "type": "uuid", "key": "FK" },
    "status"
  ]
}
```

Each row is 18 px tall under a 34 px header. Fields that do not fit are replaced by a `+N more` line, so size the node for the rows it must show: `height ≈ 46 + 18 × fields`.

Express cardinality with arrowheads on the edge, read from the “one” side to the “many” side:

```json
{ "from": "customer", "to": "order", "label": "places", "arrow": { "start": "bar", "end": "crowfoot" } }
```

`bar` is one, `crowfoot` is many, `circle` is zero or optional, and `diamond` is composition. See `examples/er-diagram.json` and `examples/library-er.svg`.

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
  "arrow": { "start": "circle", "end": "crowfoot" },
  "animate": "flow"
}
```

| Field | Default | Notes |
|---|---|---|
| `from` / `to` | — | must reference node IDs |
| `label` | null | placed on the longest segment |
| `fromPort` / `toPort` | `auto` | `top`, `right`, `bottom`, `left` |
| `accent` | false | lime, 2 px |
| `dashed` | false | `5 5` |
| `arrow` | true | `false`, a shape string, `{ shape, at }`, or `{ start, end }` |
| `animate` | null | `flow`, `draw`, `dash`, `node`, `pulse` or `travel`; `false` keeps the edge static in a build |
| `delay` / `duration` | null | seconds, for an animated edge |
| `color` | token | explicit colour |
| `points` | null | explicit polyline, bypasses routing |
| `labelPosition` | null | `{ x, y, anchor }` |

### Routing

1. Compute node centres.
2. Choose the dominant delta axis (horizontal or vertical).
3. Select the corresponding port on each node.
4. Build a Z-route through the midpoint.
5. Render before nodes so lines sit behind cards.

The route starts and ends on node borders, never inside a node. Explicit ports are useful when the automatic choice conflicts with reading order. Explicit `points` are useful for loops, buses, and shared trunks.

## Motion

Diagrams are static by default. Set `motion` to animate the whole diagram with one switch:

```json
{ "motion": "build" }
{ "motion": { "preset": "build", "step": 0.5, "start": 0.2 } }
```

The `build` preset is a choreography, not a layout:

1. Nodes with no incoming edges are level 0; every other node takes the level of its shortest path from one of them.
2. Each node reveals at `start + level × step` seconds.
3. Each edge draws 0.2 s after its source appears, over `0.8 × step` seconds, and shows its label and arrowheads when the stroke arrives.

| Field | Default | Notes |
|---|---|---|
| `preset` | — | `build` |
| `step` | 0.5 | seconds between levels, minimum 0.1 |
| `start` | 0.2 | seconds before the first level |

Overrides: an edge with its own `animate` keeps that motion, `"animate": false` keeps an edge static, and a node `delay` replaces its computed time. Without `motion`, a single node can still opt in with `"animate": "reveal"`.

Every animation plays once and holds, and all motion stops under `prefers-reduced-motion`, so the output is always the complete diagram. See `examples/org-chart-animated.json`.

## Groups

```json
{
  "x": 60,
  "y": 190,
  "width": 1160,
  "height": 150,
  "label": "APPLICATION SERVICES",
  "accent": true
}
```

Groups render as dashed boundaries with a label tab. They sit behind edges and nodes. Do not nest them more than one level.

## Annotations

```json
{
  "x": 72,
  "y": 760,
  "text": "Values are illustrative.",
  "size": 10,
  "mono": true,
  "accent": false,
  "anchor": "start"
}
```

Annotations are escaped text, not HTML.

## Legend

```json
{
  "x": 72,
  "y": 760,
  "direction": "horizontal",
  "items": [
    { "label": "PRIMARY PATH", "color": "var(--dt-accent)" },
    { "label": "SUPPORTING", "color": "var(--dt-line-strong)" },
    { "label": "ASYNC", "color": "var(--dt-line)", "dash": "5 5" }
  ]
}
```

## Programmatic API

```js
import { renderDiagram, renderHtml, routeEdge } from "../src/generator/render.js";

import { validateSpec } from "../src/generator/validate.js";

const { ok, errors } = validateSpec(spec);
if (!ok) throw new Error(errors.join("; "));

const svg = renderDiagram(spec);
const html = renderHtml(spec);
const points = routeEdge(fromNode, toNode, { fromPort: "right", toPort: "left" });
const story = renderDiagram(spec, { format: "9:16" }); // renderHtml takes { format } too
```

`format` scales the whole canvas to fit the frame, centred and unstretched, with a margin of 4 % of the shorter side (`padding` in pixels overrides it). `fitToFormat` and `exportFormats` are in `src/generator/formats.js`.

`routeEdge` accepts node boxes `{ x, y, width, height }` and optional `points`. It returns an array of `[x, y]` coordinates.

### Custom palette

`theme` gives one diagram its own colours, for example a client's brand. It holds new `#RRGGBB` values for the palette colours: `canvas`, `surface`, `surfaceRaised`, `line`, `lineStrong`, `text`, `accent`, `accentSecondary`, and optionally `textMuted`; `mode` (`dark` or `light`) is a note for editors. Every component paints with the palette's CSS variables, so shapes, connectors, arrowheads, text, icons, charts and tables all follow. The rule is keyed to that SVG, so other drawings on the same page keep their colours. In a document with sheets, `theme` is shared by every sheet.

```js
import { extractPalette, harmonize } from "../src/svg/theme.js";

const colours = extractPalette(imageData.data);        // main colours of an image, most common first
const theme = harmonize(colours, { mode: "dark" });   // full palette; accents kept readable
renderDiagram({ ...spec, theme });
```

`themePresets` holds ready-made palettes with a dark and a light version that keep their colours exact (`blue-gold`: #0A327A and #EAB424); `presetOf(theme)` tells which one a theme is.

`harmonize` takes the most common colour with a hue as the accent (or `accent` / `secondary` you choose), tints the neutrals with that hue, and lightens or darkens each accent until it reaches 4.5:1 (accent) and 3:1 (second accent) against the background. Keep the main palette as the default; use `theme` only when the user asks for other colours.

### Image nodes

`"type": "image"` places a picture: `src` is a base64 `data:image/…` URI (PNG, JPEG, GIF, WebP or SVG) or an `https` link, `label` is its alternative text, `fit` is `contain` (default, whole image) or `cover` (fills the box and crops), and `border` draws a frame. Any other source draws an empty dashed frame. Embed data URIs when the file must work offline or be exported to PNG; an outside link may not load or may block PNG export.

### Illustration nodes

`"type": "illustration"` draws a line illustration, larger and more detailed than an icon: white outline, silver detail and one lime accent. `art` is one of `monitor`, `pc-tower`, `laptop`, `laptop-slim`, `smartphone`, `keyboard`, `mouse` (computers); `cpu`, `cpu-square`, `gpu`, `gpu-dual`, `ram`, `motherboard`, `hdd`, `ssd`, `nvme`, `psu`, `fan` (components); `router`, `server-rack`, `satellite-dish`, `satellite`, `router-enterprise`, `access-point`, `poe-injector`, `switch-5`, `switch-8`, `switch-poe-8`, `switch-16`, `switch-24`, `rj45`, `patch-cable`, `wall-jack` (network and space); `building`, `datacenter`, `sun`, `solar-panel`, `plug`, `outlet`, `energy`, `battery`, `power-tower` (buildings and energy); `virus`, `antivirus`, `bug`, `error`, `warning`, `no-connection`, `cable-unplugged`, `firewall`, `phishing` (security and errors); `person`, `team`, `support-agent`, `person-laptop` (people); `doc-app`, `sheet-app`, `slides-app`, `mail-app`, `meeting-app`, `cloud-drive`, `intranet-app`, `notebook-app`, `database-app`, `form-app`, `board-app`, `todo-app`, `dashboard-app`, `flow-app`, `diagram-app`, `gantt-app`, `booking-app`, `video-app`, `whiteboard-app`, `assistant-app`, `device-app`, `identity-app`, `app-builder` (office apps: an application window for each kind of work, with no product logo). The drawing keeps its proportions inside the box. `subtitle` is written on the drawing where it has room on `monitor` (screen), `pc-tower`, `laptop` and `laptop-slim` (screen), `smartphone`, `cpu` and `cpu-square` (lid), `gpu` and `gpu-dual`, `ram`, `motherboard` (socket), `ssd`, `nvme`, `router`, `satellite-dish`, `battery`, `router-enterprise` (front panel), the switches (left panel), `rj45` (boot), `wall-jack` (label), `error` (message), `person` and `support-agent` (chest) and every office app (title bar, for the app's name); the drawing's decoration there (grid, windows, app icons, cells) gives way to the text, `caption` puts the label under it, `accent` draws the outline in lime, and `draw: true` traces the lines when it appears (once; reduced motion shows the finished drawing). `live: true` keeps the moving parts going in a loop: fans and disks turn, lights and pixels blink, signals and accents pulse, the satellite floats, the battery charges, the virus and the settings gear turn, people blink, the bug wiggles and the antivirus scans. Loops stop under reduced motion, in the editor while you edit (they play with Play), and in a presentation with `presentation.animate: false` or the `A` key. `ports` lights chosen RJ45 ports on `switch-5`, `switch-8`, `switch-poe-8`, `switch-16`, `switch-24`, `router-enterprise`, `router-wedge` (the satellite router: 1 dish port, 2 and 3 LAN, 4 power), `poe-injector` and `wall-jack`, to show where to connect: a list of port numbers, for example `"ports": [1, 14]`. Two-row switches count like a rack switch, odd ports on top and even below. The chosen ports turn lime and blink with `live`; the other ports dim and stop blinking. There are no brand logos: write the make, model or app name as text, for example `"subtitle": "RTX 4090"` or `"subtitle": "Excel"` on `sheet-app`.

### Sheet background

`background` on a sheet (or a one-sheet specification) sets what is behind the drawing:

| Value | Background |
|---|---|
| `"solid"` (default) | The palette's canvas colour. |
| `"none"` | Transparent: SVG and PNG stay see-through, to place over other designs. Video, GIF and PDF have no transparency and fill the canvas colour. |
| `"dots"` | A dot every 24 px. |
| `"grid"` | Fine lines every 16 px and a stronger line every five. |
| `"coordinates"` | The grid with its axes drawn and every fifth line numbered along the top and left edges, in sheet units (the same `x` and `y` the nodes use). |

`{ "pattern": "dots", "size": 40 }` sets the spacing (8 to 200 px). Patterns use the palette's line colours, so they follow a custom `theme`. Inside an export `format` the pattern covers the sheet and the margins keep the canvas colour. In a document with `pages` each sheet has its own background.

### Motion sounds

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

### Background music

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

### Documents with sheets

A document can hold several independent sheets in `pages`. The document keeps `title`, `description`, `lang`, `fonts`, `theme`, `presentation` and `sound`; each sheet has its own `name`, `width`, `height`, `background`, `motion`, `nodes`, `edges`, `groups`, `annotations`, `legend` and `slides`.

```js
import { pageSpec, pageCount, mergePages } from "../src/generator/pages.js";

const second = renderDiagram(pageSpec(doc, 1)); // one sheet, like any specification
const all = renderDiagram(doc);                 // every sheet on one canvas
```

`validateSpec(doc)` checks every sheet and prefixes errors with the sheet (`pages[1].nodes[0].label`). The CLI writes one SVG per sheet (`dist/doc.p1.svg`…), one HTML page with every sheet, or an interactive page that presents the sheets in order. See `examples/sheets-deck.json`.

### Interactive export and tree layout

```js
import { renderInteractive } from "../src/generator/interactive.js";
import { layoutTree } from "../src/generator/layout.js";

const placed = layoutTree(spec, { gapX: 40, gapY: 96 }); // opt-in, hierarchies only
const page = renderInteractive(placed);                   // standalone interactive HTML
```

The interactive page reads these optional fields, which the static outputs ignore:

| Field | On | Meaning |
|---|---|---|
| `info` | node, edge, group | text shown on hover and in the details panel |
| `details` | node | facts as `[key, value]` pairs or `{ key, value }` objects |
| `href` | node | link in the panel; `http:`, `https:`, `mailto:` or `#` |
| `slides` | diagram | `{ title, notes, focus }`; `focus` lists node ids |
| `presentation` | diagram | `{ progressive, loop, autoplay, animate }`; `animate: false` presents without motion |
| `theme` | diagram | custom palette for this diagram (see Custom palette) |

`renderDiagram(spec, { interactive: true })` adds `data-node`, `data-edge` and `data-group` wrappers for tools that bring their own behaviour. See [interactive export](interactive.md) and [editor](editor.md).

`renderDiagram` and `renderHtml` are lenient: they skip edges with unknown nodes and ignore unknown icons instead of throwing. Call `validateSpec` first when the spec comes from a person or another tool.

## Typography

The CLI embeds the Chakra Petch 600 Latin cut as a data URI, so standalone SVG and HTML output keeps its display headings. Library calls accept `{ fontFace }` to opt in; omit it for a smaller document that uses the installed font or system fallbacks.

`fonts` chooses a face per role from the catalogue in `src/svg/fonts.js`:

```json
{ "title": "PLATFORM OVERVIEW", "fonts": { "display": "lazenby-computer-smooth" }, "nodes": [] }
```

| Id | Licence | In the repository | ñ á é |
|---|---|---|---|
| `chakra-petch` | OFL 1.1 | yes | yes |
| `lazenby-computer-smooth`, `lazenby-computer-liquid` | CC BY-SA 4.0 | yes | yes |
| `terminator-real-nfi` | freeware, no redistribution grant | no | no |
| `tourner` | all rights reserved | no | no |
| `futuristic-armour` | all rights reserved | no | no |

The CLI embeds every face the spec asks for, Lazenby Computer when the diagram contains a terminal banner or a tech heading, and GreenSystems (solid or outline) when a text node uses `font: "brand"` or `font: "brandOutline"`. The last three are local-only: the CLI looks for their files in `assets/fonts/local/`, which git ignores. When one is embedded, the CLI warns that the output contains a font you may not be allowed to redistribute; when the file is missing, it warns and the heading falls back to Chakra Petch. It also warns when the title has accented characters the chosen face lacks. An output that embeds Lazenby Computer must credit its author; see `assets/fonts/lazenby-computer/LICENSE.txt`.

## Accessibility

- SVG documents include `role="img"`, `aria-labelledby`, `<title>`, and `<desc>`.
- IDs are scoped with a per-document prefix (`uniquePrefix`), so multiple rendered diagrams can share a page.
- HTML output includes a semantic `<main>`, `<header>`, `<h1>`, and labelled diagram section.
- Labels are escaped.

## Validation

`validateSpec(spec)` in `src/generator/validate.js` is the runtime check. It returns `{ ok, errors }`, where every error names the path of the problem. It requires:

- a non-empty `title` and a non-empty `nodes[]`;
- a unique `id` and a `label` on every node;
- known values for `type`, `kind`, `status`, `os`, `direction`, `side`, ports, anchors and `animate`;
- known font ids and roles in `fonts`;
- icon names that exist in the registry;
- edges whose `from` and `to` reference known nodes;
- a valid `arrow` form and `points` of at least two `[x, y]` pairs;
- well-formed `fields`, `rows`, `lines`, `groups`, `annotations` and `legend`.

The CLI runs it before rendering. `npm run validate` runs it on every `examples/*.json`, renders each spec, requires `<svg>` and `role="img"` in the output, and checks that every showcase exists and is valid SVG.

### Editor support

`schema/diagram.schema.json` is a JSON Schema (draft 2020-12) that mirrors the runtime rules. Reference it from a spec to get completion and inline errors in editors that support JSON Schema:

```json
{
  "$schema": "../schema/diagram.schema.json",
  "title": "Sales schema",
  "nodes": []
}
```

The schema cannot express cross-references, so duplicate IDs, unknown edge targets and unknown icon names are caught only by `validateSpec`. A test keeps the schema enums and the validator in step.

## Limitations

- No automatic layout or collision detection.
- Text wrapping uses a character budget, not font metrics. Verify long labels.
- Icons must exist in the registry; the validator rejects unknown names and the renderer ignores them.
- No external font or image requests; the CLI embeds fonts as data URIs.
- Matrix, RACI and roster tables are library components, not node types. Compose them in a script.
- A window does not clip or move the nodes inside it; position them yourself.
- Generated diagrams are static by default. Set `motion` on the spec, or `animate` on a node or edge, to opt in.

## Extending

1. Add a renderer branch in `nodeMarkup` (`src/generator/render.js`).
2. Reuse primitives from `src/svg/`.
3. Add the type to `nodeTypes` in `src/generator/validate.js` and to `schema/diagram.schema.json`.
4. Add a test in `tests/components.test.js` or `tests/catalog.test.js`.
5. Document the type in this file and in the skill's `references/generator.md`.
6. Run `npm run check`.
