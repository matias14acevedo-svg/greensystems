# Interactive HTML export

The generator can write a diagram as one interactive HTML page. The reader hovers a node to see what it is, clicks to pin its details, searches, pans and zooms, walks the diagram as a slide presentation, and exports what they see. The file has no dependencies and makes no network requests.

```bash
npm run generate -- examples/org-chart-interactive.json --interactive
# dist/org-chart-interactive.interactive.html
```

Any specification works. A diagram without hover text still gets names, types, connections, search, zoom, automatic slides and exports. Text nodes keep their appear animations on the page. The page fills the browser window, so `--format` does not apply to it; use `--svg --format` or the editor for 1:1, 16:9, 9:16, 3:4 and 4:5 files. A document with several sheets (`pages`) shows every sheet and presents them in order, one slide per sheet unless a sheet declares its own.

## What the page does

| Action | Result |
|---|---|
| Hover or Tab to a node, connection or group | A card with its name, hover text and first three facts. Direct connections stay lit, the rest dims, and active lines show their direction. |
| Click or Enter | Pins the details panel: full text, every fact, an optional link, incoming and outgoing connections as buttons. |
| Drag, wheel, pinch, `+` `−` `0` | Pan and zoom. `0` fits the diagram. |
| `/` or `Ctrl K` | Search by name, subtitle, hover text or facts. |
| `P` | Presentation: the camera frames each slide's nodes; a bar shows the title, notes and progress. |
| `→` `↓` `Space`, `←` `↑`, `1`–`9`, `Home`, `End` | Move between slides. `F` toggles full screen. |
| `R` | Replays the build animation. |
| `S` | With `"sound"` or `"music"` in the document: turns the motion sounds and the background music on or off. On, the animation plays again with its sounds and the music loops across slides. The button (a waveform) only appears in pages that have sound or music. |
| `E` | Export menu. |
| `?` | Keyboard shortcuts. |
| `Esc` | Closes the open layer, then the panel, then the presentation. |

`#node=<id>` and `#slide=<n>` in the address open the page on a node or a slide.

On a phone (760 px or less) the title takes the first row of the bar and the tools an even row under it that always fits; on a touch screen the zoom buttons and the keyboard help hide (two fingers zoom), Present keeps only its icon, menus, search and the details panel open as sheets from the bottom, and the bar and the presentation keep clear of the notch and the home bar. Where the browser has no full screen for a page (an iPhone), the full-screen button hides.

## Fields

All optional, and ignored by the static outputs.

```json
{
  "lang": "en",
  "motion": "build",
  "presentation": { "progressive": true, "loop": false, "autoplay": 8 },
  "nodes": [
    {
      "id": "eng", "label": "Engineering", "subtitle": "Product delivery", "icon": "code",
      "info": "Builds and ships the product. Owns the delivery roadmap and the release process.",
      "details": [["Teams", "2"], ["Works with", "Data & AI on product analytics"]],
      "href": "https://example.com/engineering"
    }
  ],
  "edges": [{ "from": "cto", "to": "eng", "arrow": false, "info": "Reporting line." }],
  "groups": [{ "label": "Delivery", "x": 40, "y": 240, "width": 480, "height": 300, "info": "Teams that ship the product." }],
  "slides": [
    { "title": "Engineering", "notes": "Product teams build features; quality engineering owns the release gate.", "focus": ["eng", "fe", "qa"] },
    { "title": "The whole organization", "focus": [] }
  ]
}
```

| Field | On | Rule |
|---|---|---|
| `info` | node, edge, group | Plain text. |
| `details` | node | `[key, value]` pairs or `{ key, value }` objects. |
| `href` | node | Starts with `http:`, `https:`, `mailto:` or `#`. |
| `slides[].title` | diagram | Required. |
| `slides[].notes` | diagram | Text under the title. |
| `slides[].focus` | diagram | Ids of existing nodes. Empty shows the whole diagram. |
| `presentation.progressive` | diagram | Hide nodes until a slide focuses them. |
| `presentation.loop` | diagram | Return to the first slide after the last. |
| `presentation.autoplay` | diagram | Seconds per slide, 2 or more. |
| `theme` | diagram | Custom palette. The page around the diagram — top bar, presentation bar, panels and menus — takes the same colours. |
| `music` | diagram | A track name (`slow`, `retro`, `cheerful`, `sad`, `tutorial`, `news`, `piano`, `electronic`, `techno`, `corporate`, `inspiring`, `ambient`, `lofi`, `jazz`, `hiphop`, `tropical`, `epic`, `suspense`) or `{ "track": "piano", "volume": 0.4 }`: background music composed in code (see [generator](generator.md#background-music)); off until the reader turns sound on. |
| `sound` | diagram | `true` or `{ "volume": 0.5, "style": "corporate" }`: synthesized motion sounds (see [generator](generator.md#motion-sounds)); off until the reader turns them on. `"sound": false` on a node or edge keeps it silent. |
| `presentation.animate` | diagram | `false`: slides change without camera moves and nothing in the diagram moves. The sparkles button in the presentation bar, or `A`, turns animations on or off. |
| `lang` | diagram | `en` or `es` for the page controls. |

Without `slides`, the page builds an overview slide and one slide per level of the graph.

## Exports from the page

| Item | Output |
|---|---|
| SVG | The diagram with its animations, without any page state. |
| PNG | A still image at up to 3×, capped at 16 megapixels. |
| Copy | The image on the clipboard, where the browser supports it. |
| JSON | The specification the page was generated from. |
| PDF | The browser's print dialog, with a print stylesheet that shows the complete diagram. |
| Link | The address of the current node or slide. |

## Programmatic API

```js
import { renderInteractive, interactiveData, autoSlides } from "./src/generator/interactive.js";
import { layoutTree } from "./src/generator/layout.js";
import { embedFonts } from "./src/generator/fonts.js";

const html = renderInteractive(spec);            // standalone document
const data = interactiveData(spec);              // what the page works from
const placed = layoutTree(spec, { gapY: 96 });   // tidy tree for hierarchies
```

`renderDiagram(spec, { interactive: true })` returns the SVG with `data-node`, `data-edge` and `data-group` wrappers, for tools that bring their own behaviour. Without the option, output is unchanged.

`layoutTree(spec, options)` reads the edges as parent-to-child links and returns a new specification with a centred top-down tree. Options: `gapX` (40), `gapY` (96), `top`, `margin` (64), `ports` (set bottom-to-top ports on tree edges), `grow` (enlarge the canvas when needed). Nodes without links stay where they are.

## Safety and privacy

- Text from the specification is written as text. Markup in a label or in hover text is shown as characters, never interpreted.
- The embedded JSON is escaped so it cannot close its script element.
- `href` values that are not `http:`, `https:`, `mailto:` or `#` are dropped. Links open in a new tab with `noopener`.
- The page loads nothing and sends nothing. Fonts are embedded only when the specification asks for a bundled face.

## Accessibility

- Every node is reachable with Tab and announces its name, type and hover text. Enter pins it.
- The panel, menus and presentation bar are operable from the keyboard, and `Esc` always backs out one level.
- `A` or the sparkles button turns every animation on or off; `presentation.animate: false` starts with them off.
- Under `prefers-reduced-motion` the camera jumps instead of gliding, lines do not animate, and autoplay does not start.
- Printing shows the complete static diagram.

## Design

The page uses the GreenSystems tokens, icons and components. It introduces no colour, typeface or icon. Interaction patterns — hover preview, pinned selection, camera framing, slide navigation and the export menu — were studied in [Archify](https://github.com/tt-a1i/archify) (Apache-2.0); no code from that project is included.

See also the agent skill `.agents/skills/greensystems-interactive/` for writing rules and presentation guidance, and the [editor](editor.md) for building these diagrams by hand.
