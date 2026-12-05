# Changelog

## Unreleased

### Added

- **Ten more sound styles** (twenty in all): `interface` (soft app clicks, notification blips, confirmation tones), `glass` (crystal clinks and chimes), `wood` (wooden knocks, kalimba, a shaker), `water` (droplets, bubbles, liquid swirls), `industrial` (metallic clanks, hydraulic hisses, machine motors), `typewriter` (keys, the carriage return and its bell), `alert` (sharp beeps, sirens, warning tones), `space` (sonar pings with echoes, wide drones), `cartoon` (boings, slide whistles, squeaks) and `lofi` (muffled keys, vinyl crackle). `water`, `space`, `cartoon` and `lofi` leave typing silent unless `"typing": true`. Like the others they are made in code, with a voice for each of the twelve sounds, and levelled to the same loudness as the technical style.
- **Nine more background tracks** (eighteen in all), composed in code and levelled to the same loudness: `corporate` (an upbeat piano riff, claps), `inspiring` (a piano arpeggio that builds over eight bars), `ambient` (slow pads and bells, no beat), `lofi` (a dusty swung beat, seventh chords, vinyl crackle), `jazz` (a swing ride, a walking bass), `hiphop` (a boom-bap beat), `tropical` (a dembow beat, marimba), `epic` (a string ostinato, big drums, risers) and `suspense` (a drone, a ticking clock, a heartbeat).

### Fixed

- **Video sound on iPhone and iPad (Safari)**: the video, Reels and Story exports start their sound inside the tap that exports, since Safari keeps a page silent otherwise and the recording came out mute. The AAC track keeps the standard AAC-LC description and bare frames whatever the browser's encoder hands over, so iPhone's player plays it, and the descriptor carries the track id. Play, the samples, the exports and the interactive page's sound button ask for a playback audio session, so they sound with the ring switch on silent. If a browser still gives no sound to record, the editor says so instead of a plain “Video ready”.
- **Video sound in the real-time recorder**: where the editor records video in real time (browsers without frame-by-frame encoding, or when it fails), a sheet with sound or music no longer hangs before recording: the browser announces the start of a recording with an audio track late, and the editor waited for it without drawing a frame. It now holds the opening frame while the recorder starts, keeps the audio track fed with silence from the first moment, and the file carries the sound. When a video comes out silent because the sheet has no motion sounds and no music, the editor says so and where to turn them on.

### Changed

- **Licence: PolyForm Noncommercial 1.0.0** (was MIT). GreenSystems stays public and free for any noncommercial use; commercial use needs a licence from the author, asked through an issue. `LICENSE` carries the full text, its required notice and its scope; the fonts by others keep their own licences (OFL 1.1, CC BY-SA 4.0). Everything published up to commit b09a799 (version 2.0.0 and before) stays under the MIT License for whoever obtained it.
- **Name and logo**: `TRADEMARKS.md` says how the GreenSystems name and logo may be used; the software licence does not cover them, and a changed version must use another name and no logo.
- The GreenSystems typeface follows the repository licence; its files carry the new copyright and licence in their name table.
- **Editor, presentation and gallery on phones and narrow windows**: nothing leaves the screen. The editor's toolbar no longer scrolls sideways on a phone: one row of evenly sized buttons, with zoom, snap, tidy, image and the language in a new “More” menu, which also gathers the tools that do not fit a narrow desktop window, so the title keeps its room; Preview keeps only its icon below 1000 px. The sound style and music menus take the panel's full width. The interactive page and presentation put the tools under the title on a phone, open menus, search and the details panel as sheets from the bottom, hide the zoom and help buttons on touch and the full-screen button where the browser has none (iPhone), and keep clear of the notch and the home bar. The gallery folds its links behind a Menu button below 1320 px (it used to hide them on phones), lists Illustrations in the navigation, shows one pillar per row on phones and wraps card headers and footers instead of breaking “Open SVG ↗”.
- **Video encoded frame by frame**: where the browser can encode H.264 (WebCodecs), video exports draw every frame at its exact moment and encode it, instead of filming the sheet in real time, so a slow machine or a busy tab no longer drops frames. About 16 Mbit/s, a key frame every 2 s; the motion sounds are rendered offline and encoded as AAC; `src/generator/mp4.js` writes the MP4 with its index first. Other browsers keep the real-time recorder.

### Added

- **Your own music**: “+ Upload my own music…” in the editor's music menu adds an MP3, M4A, AAC, WAV, OGG, Opus, FLAC or WebM file (up to 40 MB) as background music. It is kept in the browser (IndexedDB, beside added typefaces), never uploaded, and the document saves `"music": "file:Name"`; Play, video, Reels, Story, the HTML export and Preview carry it, looped with a fade in and out. `isFileTrack()`, `fileTrackName()` and `FILE_MUSIC_GAIN` in `src/generator/music.js`; `renderInteractive(spec, { musicSource })` embeds the file; schema and validator accept the `file:` form.
- **Background music**: `music` on the document picks one of nine original tracks composed in code with Web Audio: `slow`, `retro` (8-bit), `cheerful`, `sad`, `tutorial`, `news`, `piano`, `electronic` and `techno` (`"music": "piano"` or `{ "track", "volume", "enabled" }`, volume 0.4 by default). No audio files, no recordings: chord progressions, tempos and synthesized instruments (pads, piano, bells, chiptune, plucks, bass, drums, a squelchy synth line), with variations from a fixed seed, levelled to the same loudness. It fades in and out and plays under the motion sounds in the editor's Play, in the video, Reels and Story exports (in the audio track) and in the interactive page and presentation when the reader turns sound on, looping across slides. The editor has “Background music”, “Music volume, %” and “Listen to the music” on the diagram. `musicEngine()` in `src/interactive/music.js` (self-contained, inlined only when used), `musicTracks` and `musicOptions()` in `src/generator/music.js`; schema and validator accept it.
- **Instagram Reels and Story export**: two entries in the editor's Export menu give the open sheet as a vertical 1080 × 1920 MP4 at 30 frames per second, with its sound, fitted inside a safe margin so Instagram's bars, buttons and caption do not cover it (Reels: 220 px top, 420 px bottom, 140 px right, 60 px left; Story: 250 px top and bottom, 60 px sides; a Story lasts at most 60 s). `socialFormats` in `src/generator/formats.js`; `fitToFormat()` and `renderDiagram()` take an `inset` for uneven margins.
- **Charts and tables that build in**: `grow: true` on chart, data-table, matrix, raci, roster and table nodes: bars grow one by one, lines draw with each point appearing as the line reaches it, a donut sweeps its ring, progress bars fill, rows enter one by one. It starts just after the node appears, plays once and holds, and stops under reduced motion; it plays in video and GIF and has its own sounds (pop per bar, sweep for lines, rings and progress bars, a soft tap per row). New motion classes `dt-anim-grow`, `dt-anim-stretch`, `dt-anim-arc`, `dt-anim-fade` and `dt-anim-row`; a `motion` option on `barChart`, `lineChart`, `donutChart`, `progressBar`, `dataTable` and the four tables. The editor has “Build in when it appears” on those nodes. Schema and validator accept it.
- **Nine illustrations, animated with `live`**: `tablet-slim` (iPad-like, thin bezels) and `tablet-punch` (Android, punch-hole camera), `moon` (a crescent with twinkling stars), `light-bulb` (lit, glowing filament and rays), `light-bulb-burnt` (a spark and smoke), `phone-charger`, `ups` (a backup battery charging), `fire` and `checklist` (ticks that fill in one by one). 150 illustrations in all.

## 2.0.0

### Changed

- **The design system is now GreenSystems.** New logo, traced from the supplied artwork and drawn as paths in the palette: the outlined GREEN and its frame in Electric Lime (`#B9F21D`), SYSTEMS in Technical White (`src/svg/logo.js`, `brandLogo()` in `src/svg/brand.js`, `assets/brand/logo.svg`). The square mark is the logo's G inside the corner brackets, for the favicon and narrow screens. The gallery, the editor, the HTML and interactive exports, the brand board, the lockup and the social preview use them.
- **Breaking: the skills are renamed** `greensystems`, `greensystems-editor` and `greensystems-interactive` (were `dark-technical`, `dark-technical-editor` and `dark-technical-interactive`), and so is the package. Reinstall them under the new names. The repository moves to `matias14acevedo-svg/greensystems`.
- The editor carries a design, language and choices saved under the old name over to the new one on the first visit.
- Internal prefixes (`dt-` classes, `--dt-` variables, the `dt-generate` command) keep their names, so existing specifications, styles and scripts keep working.

### Added

- **Skill presentation**: `examples/skill-presentation.json` presents the three skills with the GreenSystems logo in two sheets, 16:9 (grid) and 9:16 (dots), animated and with motion sounds, in Spanish; it is in the editor's Open menu. Its figures (163 icons, 150 illustrations, 5 sheet formats, no dependencies) come from the repository, and a test keeps the embedded logo equal to `assets/brand/logo.svg`.
- **Text size on cards**: `textScale` now also grows the label, subtitle and icon of plain cards (`rect`), with the “Text size, %” field in the editor.
- **Sheet backgrounds**: `background` on a sheet is `"solid"` (the default, unchanged), `"none"` (transparent: SVG and PNG stay see-through; video, GIF and PDF fill the canvas colour), `"dots"`, `"grid"` or `"coordinates"` (the grid with its axes numbered in sheet units), or `{ "pattern", "size" }` for the spacing (8 to 200 px). Patterns are SVG `<pattern>`s in the palette's line colours, scoped to each drawing, and each sheet of a document keeps its own (`backdrop()` and `backgroundOf()` in `src/svg/components.js`). The editor has “Sheet background” and “Spacing, px” on the diagram; a transparent sheet shows as a dashed outline. Schema and validator accept it.
- **Fix: touch and resize errors in the editor.** Capturing a pointer that had already ended (a very quick tap, a touch the browser cancelled) threw an error, and so could a resize while the page was closing; both are now ignored. The interactive page's panning does the same.
- **Sound styles at the same loudness**: every sound of every style was measured (its loudest 50 ms, rendered offline) and each style now plays near the technical one's loudness (minimal stays a little quieter), with the sounds that came out far below the rest of their style lifted.
- **Templates with sound**: the announcement templates carry the sound style that fits them: corporate for scheduled maintenance, cheerful for a new system, serious for phishing alerts and service disruptions.
- **More examples**: `skill-presentation-en.json` is the skill presentation in English, and `sheet-backgrounds.json` shows the five sheet backgrounds, one per sheet; both are in the editor's Open menu.
- **Fold the panel on a phone**: an arrow at the start of the editor's dock folds the open Library or Properties panel away, so the canvas takes the screen, and brings the same panel back.
- **Sound styles**: `sound.style` picks the character of the motion sounds: `technical` (the clean blips and sweeps, default), `serious` (low, muted thuds, a dark air and a deep bell), `corporate` (soft marimba notes and light chimes), `cheerful` (bubbly pops, ticks that climb a pentatonic scale, arpeggios, a glockenspiel and a slide whistle), `minimal` (short, quiet sine taps), `calm` (slow, airy notes and warm pads), `cinematic` (impacts, risers and low booms), `elegant` (bells and soft piano-like notes), `retro` (8-bit square-wave blips) or `futuristic` (chirps, laser glides and warbling drones). Minimal, calm, cinematic and elegant have no typing sound; `sound.typing` (`false` or `true`) silences or brings back the typing of letters and terminal lines in any style, with “Typing sound” in the editor. Every style has a voice for each of the twelve sounds, so the moments do not change, only how they sound; all still synthesized with Web Audio. The editor has “Sound style” next to the volume (choosing one plays a sample) and “Listen to the sound style” (`soundSample()` plays every sound once). The video export and the interactive page use the document's style. Schema and validator accept it.
- **Motion sounds**: `"sound": true` (or `{ "volume": 0.5 }`) on a document plays short synthesized sounds when things appear: a pop for elements, typing ticks for letters and terminal lines, soft taps for words, a whoosh for rising, split, mask and marquee text, a thump for weight, a rising sweep for connectors drawing, a zip for connector loops, a hum for neon, a pen tracing illustrations, a ping when their accents light, beeps for lights and ports that start blinking and a spin-up for fans and moving parts. No audio files and no licences: everything is made in code with Web Audio (`src/interactive/sound.js`). The timeline is read from the rendered animation (`soundTimeline()` in `src/generator/sound.js`), so the editor's Play, the video export (as its audio track) and the interactive page and presentation (a sound button and `S`, after a click) play the same sounds at the same moments. Off by default; the editor has the switch and the volume on the diagram and “Sound when it appears” on each node and connection (`"sound": false`). Schema and validator accept them; SVG, PNG, GIF and PDF stay silent.
- **GreenSystems typeface**: the logo's letters redrawn as a complete font in two cuts, **GreenSystems** (solid, like SYSTEMS) and **GreenSystems Outline** (hollow, like GREEN), in `assets/fonts/greensystems/` as `.otf` to install and `.woff2` for pages, MIT. The eight letters of the logo were measured (bars, stems, corner chamfers, the slanted bar ends) and every other glyph follows the same rules: A–Z, small capitals for a–z, 0–9, Á É Í Ó Ú Ü Ñ in both cases, ¿ ¡ « » and the ASCII signs. Text nodes take `font: "brand"` or `font: "brandOutline"` (also in the editor's Typeface menu), documents can give it a role with `"fonts": { "display": "greensystems" }`, `--dt-font-brand` and `--dt-font-brand-outline` are new tokens, and exports embed the face when the drawing uses it. The font is built without dependencies by `npm run build:font` (`tools/build-font.js`, CFF OpenType and WOFF2 writers in `tools/font/`); `npm run check` and CI verify the committed files. The typography sheet shows both cuts, and the gallery hero title is set in it (TECHNICAL and RENDERED. in the outline cut, CLARITY, solid) instead of Tektur.
- **Text appear effects**: `scramble` (letters flicker through random characters), `mask` (palette colours flowing inside the letters), `marquee` (the text runs across its box), `weight` (units swell bold as they appear, and under the pointer) and `split` (each letter flies in and assembles) for `textMotion.effect`, with the names in the editor and a duration field (seconds per pass for a marquee). Scramble and split draw one layer per letter that repeats the line with the other letters invisible, so each letter lands where the typeface puts it; every effect is plain CSS, so it shows in video and GIF exports and stops under `prefers-reduced-motion`.
- **Neon connectors**: `neon` on edges (`true` or `accent`, `accentSecondary`, `text`, `lineStrong`) and a “Neon glow” field in the editor. The line, its heads and its motion glow through one shared SVG filter over a thin light core, and the glow shows in PNG, PDF, video and GIF exports. Arrowheads in Lime Dark and Technical White now take their own colour.
- **Connector thickness**: `thickness` on edges (0.5 to 12 px) and a “Thickness, px” field in the editor. Arrowheads grow with lines thicker than 2 px (`headScale` in `src/svg/components.js`, markers sized through their `viewBox`), a thick line stops inside its head so its round end does not show past the tip, and the label moves up to clear the line. Default lines are unchanged.
- **Text size for charts, tables, windows, terminals and connector labels**: `textScale` (0.5 to 4) on chart, data-table, matrix, raci, roster, table, window and terminal nodes and on edges, and a “Text size, %” field in the editor. Text keeps its anchor and the middle of its line (`scaleText` in `src/svg/utils.js`), tables shorten text for the new size, and terminals lay their lines out again.
- **Animation and video length**: node `duration` sets how long an entrance or an illustration's tracing lasts, edges show their `duration` in the editor, and a sheet's `videoDuration` (1 to 120 s) fixes the length of its video and GIF export.
- **Empty canvas on every visit**: an option in the editor's Open menu deletes the saved design when the editor is left and starts every visit empty.
- **Fix: illustrations traced with `draw` ended incomplete in video and GIF exports.** The tracing kept its dash pattern after it finished, and rounded rectangles drawn into an image came out about 80% traced. The `dt-draw` animation now ends with no dash, so the last frame matches the still drawing.
- **PDF export in the editor**: Export → PDF writes every sheet into one file, one page per sheet at the sheet's size (or the chosen format), drawn at twice the size and stored without loss, with a dependency-free writer in `src/generator/pdf.js`.
- **Skill reference**: the illustration list in `references/generator.md` now names all 141 arts (the satellite set, `office-suite` and the twenty `tile-*` icons were missing).
- **Announcement templates and GIF export in the editor**: Open → Announcement templates has scheduled maintenance, new system available, phishing alert and service disruption in English and Spanish (`examples/templates/`, built by `tools/build-templates.js` and checked by `npm run check`), each a 9:16 story and a 1:1 post with motion and [placeholders] for the facts. Export → GIF makes a looping animated GIF of the open sheet (720 px long side, about 14 fps, up to 256 colours) with a dependency-free writer in `src/generator/gif.js`.
- **Sheet formats to work in, and video export in the editor**: a format button next to the sheet tabs (also the Page format field) turns the open sheet into 16:9, 9:16, 1:1, 3:4 or 4:5; with “Fit the content to the new format” the content is centred and, if needed, shrunk as one block (`resizePage` in `src/editor/model.js`). Export → Video records the sheet's animations as MP4 (WebM where MP4 is not available), up to 30 fps with the long side at 1920 px, at the original size or in the chosen format, with no dependencies.
- **Editor on a phone**: up to 820 px wide (and on a phone on its side) a dock switches between Library, Canvas and Properties, shown as a sheet under the canvas; the toolbar scrolls sideways; two fingers pinch to zoom and pan; items added from the library appear centred with their properties open; bigger handles for touch, 16 px fields (no zoom on focus), menus as a sheet above the dock, safe areas respected, and the canvas keeps its zoom and centre when a panel opens. The desktop layout is unchanged.
- **34 new illustrations in three new groups** (141 in all, 11 groups). Servers, data and code: tower, blade and cloud servers, a database, replicated databases, a database backup, a data table, a code file that takes the language as text (PY, JS, SQL…), a code editor, a terminal, code branches and an API. Photos, video and music: picture, photos, video player, film strip, camera, video camera, music, audio and video files (MP3, MP4), headphones, a CD and a USB drive. Tools and vehicles: screwdriver, cordless drill, toolbox, wrench and hammer, safety helmet, electric car and electric pickup. Also two phones (camera island, punch-hole camera) in Computers and a person taking a photo in People. Original drawings, no language, car or phone logos: those names are search keywords. Every one has a moving part.
- **Ports that blink** on switches, the enterprise router, the PoE injector and the wall jack: `"ports": [1, 14]` on an illustration node lights those RJ45 ports in lime, to show where to connect; they blink with `live` and the other ports dim. In the editor, a selected switch shows a port grid laid out like the device (odd ports on top on two-row switches) with All and None; the first port picked turns the motion on. `illustrationPorts(name)` and `illustrationsWithPorts` give the layout; the schema and validator accept `ports`.
- **Typefaces from a file in the editor**: the text Typeface menu has “+ Add typeface from file…” (.ttf, .otf, .woff, .woff2). The font is kept in the browser (IndexedDB), never uploaded, shown as “From file — name”, embedded in SVG, PNG, ZIP and interactive exports, and can be removed from the browser. Text nodes accept `"font": "file:Family name"` (validator and schema); without the file loaded the text uses the body face.
- **Overview hero in a HUD frame**: the tag, title and lede sit in a frame with cut corners, a raised tab and a lime edge; the tag is a lime pill, the title is set in Tektur 900 (TECHNICAL outlined in lime, CLARITY solid, RENDERED outlined in grey), with moving lime stripes and a DT badge. Tektur ships in `assets/fonts/tektur/` under the SIL Open Font License 1.1.
- **Satellite internet kit, 8 illustrations** (107 in all) in the Network group: flat dish on a stand and a self-aligning dish (signal arcs pulse, the panel tilts), the router from the back with numbered ports (1 dish, 2 and 3 LAN, 4 power; `ports` makes one blink) and from the top with a pulsing light ring, a coiled dish cable whose length goes as text, the dish alignment screen and the Wi-Fi network screen on a phone (the network name goes as text), and the whole setup from dish to router to power. Original drawings, no brand marks: search finds them as Starlink. 54 drawings take text.
- **20 animated app icons** in a new App icons group (99 illustrations in all): square tiles with an original drawing of each kind of app, each with a moving part. Documents (a cursor blinks), spreadsheet (cells light up), presentation (a bar fills), mail (a badge blinks), chat and meetings (typing dots), cloud files (an arrow rises), team sites, notebook (the pen wiggles), task board (a card floats), forms, reports, automation, security (a scan line), AI assistant (sparkles), bookings, to-do (a check appears), whiteboard, video, device management (a gear turns) and browser. No product logos, letters or brand colours: search finds them by app name (Word, Excel, Teams, Outlook, OneDrive, SharePoint, Copilot, Intune, Edge…), and the name goes in the label.
- **Office suite illustration** (`office-suite`, 79 drawings in all): seven app tiles (documents, spreadsheet, meetings, security, mail, slides, cloud files) float around a hub, joined by lines that carry lime pulses; the hub takes the suite's name as text, for example 365. Original marks, no product logos; search finds it as Office 365 or Microsoft 365. 51 drawings take text.
- **47 more illustrations, 78 in all**, in three new groups and a larger network group. Network: enterprise router, Wi-Fi access point, PoE injector, switches with 5, 8 (also PoE), 16 and 24 ports with link lights, RJ45 connector, patch cable and network wall jack. Security and errors: virus, antivirus shield, software bug, error window, warning, no connection, unplugged cable, firewall and phishing email. People: person, team, support agent and person at a laptop, whose eyes blink. Office apps: 23 application windows (documents, spreadsheets, slides, mail, meetings, cloud drive, intranet, notes, database, forms, task board, checklist, dashboard, automation, diagrams, project timeline, bookings, video, whiteboard, AI assistant, device management, identity, app builder). No product logos: they are found by product name (Word, Excel, Teams, Cisco, Ubiquiti…) and take the name as text in the title bar. New moving parts: `turn`, `wink`, `wiggle` and `scan`. 50 drawings take text.
- **Illustration explorer** at `gallery/illustrations.html`, built like the icon explorer: all the drawings moving, search by name or keyword (brands included), filter by group, a text box that writes on the drawings that take it, switches for motion and line tracing with a replay, and per drawing its group, motions, keywords, Copy SVG, Download and the diagram node to paste into a spec. The Illustrations card in the gallery links to it.
- **Line illustrations**: `src/svg/illustrations.js` with 31 drawings in four groups — computers (monitor, desktop tower, laptop, slim laptop with notch, smartphone, keyboard, mouse), components (two processors, two graphics cards, memory, motherboard, hard drive, SSD, M.2 drive, power supply, fan), network and space (Wi-Fi router, server rack, flat satellite dish, satellite) and buildings and energy (office building, data center, sun, solar panel, plug, wall socket, energy, battery, power line tower). White outline, silver detail, one lime accent, no brand logos. `"type": "illustration"` with `art`, `subtitle` written on the drawing, `caption`, `draw` (traces the lines once) and `live` (moving parts loop: fans and disks turn, lights blink, signals pulse, the satellite floats, the battery charges; off under reduced motion, while editing and in a still presentation). Sixteen drawings take text, where their decoration gives way to it. In the editor they are four library groups, searchable by brand. Showcase: `examples/library-illustrations.svg`.
- **Ready-made palettes**: `themePresets` in `src/svg/theme.js`, starting with Blue and gold (#0A327A and #EAB424). Each has a dark version (blue panels on a darker blue, gold accent) and a light version (blue accent, gold second accent) that keep both colours exact; `presetOf` recognises them. In the editor they appear under “Ready-made palettes”, and Dark or Light switches between the two versions.
- **Insert image button** in the editor toolbar, also on the `I` key: it opens the file picker and places the picture in the middle of the view.
- **`image` icon** in the Files category: a picture, photo or logo file. The set now has 163 icons.
- **Library tabs** take the width of their word, so “Diapositivas” no longer runs out of the panel.
- **Text style in the properties panel**: with a text selected, the library text styles (Headline, Subheading, Paragraph, Label, Animated words, Typewriter) restyle it in one click and keep its words, position, width and coloured words. `applyTextStyle` and `textStyleOf` in `src/editor/model.js`.
- **Terminal line colours in the editor**: in “Lines”, `+ `, `* ` and `~ ` keep an output line accent, strong or muted (earlier, editing the text dropped those colours), and “Colour of each line” sets them with one button per line. `formatTerminal`, `parseTerminal` and `setLineTone` in `src/editor/model.js`.
- **Exported pages wear the palette**: with a `theme`, the interactive page (top bar, presentation bar, panels, menus, help and toasts) and the static HTML page take the diagram's colours and colour scheme; `pageColors` in `src/svg/theme.js` derives them. Without a theme nothing changes.

## 1.8.0

### Added

- **Sheets**: a document can hold several independent sheets in `pages`, each with its own size, content, build animation and slides; `title`, `description`, `lang`, `fonts` and `presentation` are shared. `src/generator/pages.js` gives one sheet as an ordinary specification (`pageSpec`) or lays them all out on one canvas (`mergePages`). The validator checks every sheet and the JSON Schema describes `pages`.
- Rendering a document with sheets shows them one under another, framed and named. The CLI writes one SVG per sheet, or only `--sheet n`. The interactive page presents the sheets in order: each sheet's slides, or one slide that frames the sheet.
- **Editor**: sheet tabs under the canvas, `+` to add a sheet, and name, duplicate, move and delete in the properties panel. SVG and PNG export the open sheet; the ZIP holds every sheet in every format; the interactive page presents every sheet. Undo covers sheet changes.
- `examples/sheets-deck.json`.
- **Custom palette**: `theme` gives one diagram its own colours. Every component already paints with the palette's variables, so shapes, connectors, arrowheads, text, icons, charts and tables follow, and the rule is keyed to that SVG so nothing else on the page changes. `src/svg/theme.js` adds `extractPalette` (main colours of an image) and `harmonize` (a dark or light palette with neutrals tinted by the accent and accents kept at 4.5:1 and 3:1 against the background). The interactive page paints its stage with the palette's background.
- **Image nodes**: `"type": "image"` with `src` (base64 `data:image` URI or `https`), `fit` (`contain`, `cover`) and `border`. Unsupported sources draw an empty frame.
- **Presentation without animation**: `presentation.animate: false` changes slides without camera moves and stops every animation; the sparkles button in the presentation bar, or `A`, switches it.
- **Editor**: the Image card uploads pictures, and dropping or pasting an image adds one (scaled to 1600 px). The image inspector sets fit and frame, replaces the picture or takes a palette from it. “Diagram palette” edits the open document's colours only — colour fields, Dark or Light, From an image…, the colours found as accents, Original palette — while the editor keeps its own. “Animations in the presentation” saves `presentation.animate`.

## 1.7.0

### Added

- **Text nodes**: `"type": "text"` with size, weight, font role, palette colour, alignment, line height, tracking and capitals. `marks` colour or bolden single words, whole sentences or a matched phrase. `textMotion` makes text appear by word, sentence, line or letter with fade, rise, ink or type; it plays once, holds, and stops under `prefers-reduced-motion`. The CSS is added only when a text uses it. `richText()` in `src/svg/text.js`.
- **Geometry**: ellipse, circle, square, triangle, right triangle, diamond, pentagon, star, cross, ring, semicircle and a free arrow (`line-arrow`). `geometry()` in `src/svg/geometry.js`.
- **Icon, chart and table nodes**: `icon` (tile, badge, plain), `chart` (bar, line, area, donut, progress), `data-table`, `matrix`, `raci` and `roster`, all from the eight main colours. The validator and the JSON Schema check every new field.
- **Export formats**: `renderDiagram(spec, { format })`, `renderHtml(spec, { format })` and `--format 1:1|16:9|9:16|3:4|4:5|all` in the CLI fit a diagram, centred and unstretched, into 1080×1080, 1920×1080, 1080×1920, 1080×1440 or 1080×1350.
- **Editor**: library with search and groups for text, geometry, charts, tables and fourteen connector styles; an Icons tab with search and categories; a words editor to colour and weight words or sentences; appear animations per text and per node; Play (`P`); page format; SVG and PNG in every format and one ZIP with all of them; English and Spanish interface.
- **Skills for more agents**: a `.github/skills` mirror for GitHub Copilot, and `npm run pack:skills` to build upload ZIPs for Claude.ai, ChatGPT and the OpenAI API (also published under `downloads/skills/` on the site). `docs/agent-compatibility.md` lists the folders each agent reads, with sources.
- `examples/content-kit.json`, with illustrative sample data.

### Changed

- GitHub Actions run on Node 24: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5` and `actions/deploy-pages@v5`. The Pages artifact keeps hidden files, so `.agents/` and `.nojekyll` are still published.

## 1.6.0

### Added

- **Interactive HTML export**: `npm run generate -- <spec>.json --interactive` and `renderInteractive(spec)` write one self-contained page. Hovering a node, connection or group shows a card with its text and facts and lights its direct connections; clicking pins a details panel with incoming and outgoing links. The page has search, pan and zoom (drag, wheel, pinch, keyboard), a replay button, deep links (`#node=`, `#slide=`), a shortcut sheet, a print stylesheet, and English or Spanish controls. It loads nothing from the network.
- **Presentation mode**: slides frame their `focus` nodes with an animated camera, dim or progressively reveal the rest, and show a title, notes and progress bar. Arrow keys, Space, number keys, Home and End navigate; `F` toggles full screen. Optional autoplay and loop.
- **Exports from the page**: clean SVG with its animations, PNG at up to 3×, image to the clipboard, the JSON specification, print to PDF and a link to the current view.
- **Specification fields**: `info` on nodes, edges and groups; `details` and `href` on nodes; top-level `slides` and `presentation`. The validator and the JSON Schema check them. Static SVG and HTML output ignore them.
- **`renderDiagram(spec, { interactive: true })`** wraps nodes, edges and groups in `data-node`, `data-edge` and `data-group` groups. Default output is unchanged.
- **Tree layout**: `layoutTree(spec)` in `src/generator/layout.js` arranges a hierarchy as a centred top-down tree, sets reporting-line ports and grows the canvas when needed. It is opt-in; the generator still places nodes where the specification says.
- **Diagram editor** in `editor/`, served at `/editor/` by `npm run gallery`: shape library drawn by the renderer, select, move, resize and connect on an 8 px grid, properties for nodes, connections and the diagram, slides, “add a direct report”, “tidy”, undo and redo, live validation, browser storage, and export to JSON, SVG, PNG and interactive HTML.
- **Editor model**: `src/editor/model.js` holds every editing operation as a pure function and a linear undo history. No DOM, no dependencies.
- **Two new skills**: `dark-technical-interactive` (hover text, slides, presentation rules, an interactive org chart template) and `dark-technical-editor` (architecture, interaction rules, interface kit, an editor screen template). `tools/sync-skills.js` now mirrors every skill under `.agents/skills/`.
- **Example**: `org-chart-interactive.json`, a ten-unit organization with hover details and a six-slide walkthrough.
- **Docs**: `docs/interactive.md` and `docs/editor.md`.
- **Tests**: 17 new tests in `tests/interactive.test.js`. 69 tests in total.

### Changed

- The gallery navigation links to the editor, and its spacing tightens below 1200 px so the extra link fits. Nothing else in the gallery changed.
- `tools/serve-gallery.js` prints the editor address next to the gallery address; `npm run editor` is an alias of `npm run gallery`.
- `motionStyles` and the generator `VERSION` are exported for the interactive export.

### Notes

- The existing gallery, components, icons, colours and generated showcases are unchanged apart from the version number and the editor link. The interactive page and the editor use the existing tokens and registry icons and add none.
- Hover preview, pinned selection, camera framing, slide navigation and the export menu follow interaction patterns studied in [Archify](https://github.com/tt-a1i/archify) (Apache-2.0). No code from that project is included.

## 1.5.0

### Added

- **Shape catalogue**: twenty shapes in `src/svg/shapes.js` with fixed meanings — `parallelogram`, `trapezoid`, `manual-input`, `document`, `multi-document`, `subprocess`, `stadium`, `delay`, `off-page`, `merge`, `octagon`, `step`, `block-arrow`, `cloud`, `queue`, `card`, `note`, `callout`, `bracket` and `actor`. `shape(id, …)` draws any of them; `shapeCatalog` lists them by family.
- **Eleven new arrowheads**, eighteen in total, grouped in three families. Direction: `double`, `harpoon`, `cross`. Structure: `diamond-open`, `triangle-open`, `circle-open`, `square`. Cardinality: the compound heads `one-only`, `zero-one`, `one-many` and `zero-many`, which state both limits of an entity relationship in one head.
- **Tables** in `src/svg/tables.js`: `matrixTable` (comparison with check, dash and partial cells), `raciMatrix` (with an optional legend), `keyValueTable` and `rosterTable` for the people behind an org chart.
- **Windows and terminals** in `src/svg/windows.js`: `windowFrame` draws macOS or Windows chrome around any content, and `terminal` fills it with prompt lines, output tones and banners.
- **Typing terminals**: `typing: true` types each command once, character by character, with a moving caret; output follows each command. `terminalDuration()` chains terminals. It is CSS inside the SVG, and static renderers and reduced-motion viewers show the finished screen.
- **40 new icons**, 162 in total: more directions, flowchart symbols, people and contact icons for org charts (`crown`, `vacancy`, `user-plus`, `headset`, `mail`, `phone`, …), table structure, windows, and status marks.
- **Tech typeface**: Lazenby Computer by Andrew Young (CC BY-SA 4.0) in two cuts, Smooth and Liquid, self-hosted in `assets/fonts/lazenby-computer/`. `heading(…, { face: "tech" })`, `--dt-font-tech` and `font.tech` in the tokens.
- **Font catalogue**: `src/svg/fonts.js` records each face with its role, licence and character coverage. `svg(content, { fonts })` and `"fonts"` in a JSON spec choose a face per role. `src/generator/fonts.js` embeds them as data URIs.
- **Local-only fonts**: `assets/fonts/local/` is ignored by git. Terminator Real NFI, Tourner and Futuristic Armour are registered as local-only; the CLI embeds them in your own output when the files are present and warns about redistribution. `npm run fonts:preview` writes `dist/typography-local.html`.
- **Named main palette**: `palette` exports the eight colours — Carbon Black, Graphite, Dark Steel, Technical Grey, Silver, Technical White, Electric Lime and Lime Dark — and `paletteDistribution` the 65/20/8/7 shares.
- **Generator node types**: every shape id, plus `window`, `terminal` and `table`, with the fields `rows`, `lines`, `os`, `typing`, `speed`, `prompt`, `direction` and `side`. Edges end on the outline of slanted and curved shapes.
- **Showcases**: `library-shapes.svg`, `library-tables.svg`, `library-windows.svg`, `library-typography.svg` and `library-palette.svg`, with gallery cards.
- **Examples**: `flowchart-shapes.json` and `terminal-windows.json`.
- **Skill**: references for shapes and tables and for windows and terminals, a terminal-window template, the arrowhead families, the named palette and the font licensing rules.
- **Tests**: 17 new tests in `tests/catalog.test.js`. 52 tests in total.

### Changed

- New components use only the eight colours of the main palette. `textMuted`, `lineSubtle` and the status colours remain for the existing components and are documented as extras outside the palette.
- The brand board shows the eight named swatches.
- The arrowhead poster groups the heads by family, and the icon poster grew to hold 162 icons.
- `tools/dt-generate.js` embeds the fonts a specification asks for and prints licence and coverage warnings.

### Notes

- Window buttons are grey with one lime detail. Red, yellow and green buttons are not in the palette and are not drawn.
- Lazenby Computer has no lowercase: lowercase letters render as capitals.
- The three local-only faces have no ñ or accented vowels. Their licences do not grant redistribution, so their files are not in the repository and no committed file embeds them.
- A file that embeds Lazenby Computer must credit its author under CC BY-SA 4.0. The licence covers the font, not the diagram.

## 1.4.0

### Added

- **Entity relationship diagrams**: `entity()` renders a table card with a header, typed field rows and key badges such as `PK` and `FK`. Rows that do not fit collapse into a `+N more` line.
- **`entity` generator node type** with a `fields` array of names or `{ name, type, key }` objects.
- **Spec validation**: `validateSpec()` in `src/generator/validate.js` checks a JSON specification without dependencies and returns one error per problem, each with its path.
- **JSON Schema**: `schema/diagram.schema.json` (draft 2020-12) for editor completion and inline errors. Every bundled example references it.
- **ER showcase**: `examples/library-er.svg`, the `examples/er-diagram.json` specification and a gallery card.
- **AI platform example**: `examples/ai-platform.json` with service, database, person and metric nodes, icons and explicit ports.
- **Skill**: an entity relationship template, an ER section in the diagram-type reference, and validation guidance in the generator reference.
- **Node entrance motion**: `reveal()` wraps any fragment in a one-shot fade and rise, with `delay`, `order` and `step` to sequence siblings.
- **Connector timing**: `connector()` accepts `duration` and `delay` in seconds for every motion.
- **Animated hierarchy connectors**: `hierarchyConnector()` accepts `animate`, `duration` and `delay`. `"draw"` grows the tree from the parent; `"flow"` and `"travel"` send one signal that splits at the bus; `"pulse"`, `"dash"` and `"node"` are also supported.
- **`"motion": "build"`** for JSON specs: nodes reveal level by level and each edge draws after its source. Nodes also accept `animate: "reveal"` and `delay`; edges accept `delay` and `duration`.
- **Animated org chart showcase**: `examples/library-organigram-motion.svg`, the `examples/org-chart-animated.json` specification and a gallery card with a replay control.
- **Skill motion guidance**: a Motion section in the skill, timing, hierarchy and choreography rules in the connector reference, an animated org chart recipe, and a motion audit in the quality checklist.
- **Tests**: 13 new tests covering entity rendering, overflow and escaping, cardinality edges and head placement, specification validation, schema and validator parity, every bundled example and template, node entrances, connector timing, animated hierarchies and the build sequence. 35 tests in total.

### Changed

- The CLI validates a specification before rendering. An invalid spec prints its problems and exits with status 1 without writing a file.
- `npm run validate` uses `validateSpec()` and also rejects rendered output containing `NaN` or `undefined`.
- A connector drawn with `animate: "draw"` now reveals its label when the stroke arrives, like its arrowheads, and stays hidden during a `delay`.

### Fixed

- `bar` and `circle` arrowheads now sit just outside the connector endpoint. They were drawn on the endpoint itself, so a node covering the connector end hid the “one” bar and half of the “optional” circle.
- The CLI no longer renders a specification with duplicate IDs, unknown icons or edges to unknown nodes.
- `org-chart-advanced.json` (example and template) had overlapping cards, a node outside the canvas and reporting lines leaving from the side of the parent. It now uses a trunk-and-branch layout with top and bottom ports and no arrowheads.

### Notes

- `renderDiagram()` and `renderHtml()` remain lenient and do not throw on an incomplete spec; call `validateSpec()` first when the input is untrusted.

## 1.3.0

### Added

- **Connector arrowhead catalogue**: `triangle`, `open`, `chevron`, `bar`, `circle`, `diamond` and `crowfoot`, with `start`, `end` and `both` placement. `arrow` now accepts a shape string, `{ shape, at }`, or `{ start, end }`; `true` and `false` remain compatible.
- **New connector motions**: `pulse` for active paths and `travel` for a packet or signal moving along a route. Existing `flow`, `draw`, `dash` and `node` motion work with every arrowhead.
- **On-demand marker generation**: `svg()` emits only the markers a document references, including start markers and the `warning` and `info` tones.
- **20 new icons**: `server-rack`, `server-tower`, `container`, `cluster`, `load-balancer`, `database-replica`, `bucket`, `cache`, `queue`, `router`, `switch`, `api`, `gateway`, `cdn`, `firewall`, `logs`, `monitoring`, `browser`, `tablet` and `sensor`.
- **Networking and Devices categories**, bringing the set to 122 icons across 13 categories.
- **Arrowhead showcase**: `examples/library-arrowheads.svg` plus a gallery catalog section.
- **Documentation**: connector API, icon catalogue, skill references and README updated for the expanded grammar.

### Changed

- `monitor`, `laptop` and `smartphone` moved from Infrastructure to Devices.
- `legendItem()` accepts the same arrowhead forms as `connector()`.
- The legacy `arrow: "accent" | "muted" | "danger"` tone shortcut still works and now also supports `warning` and `info`.

### Fixed

- Arrowheads now match `warning` and `info` connector colours instead of falling back to the default silver marker.

## 1.2.0

### Added

- **Icon system**: 102 outline icons on a 24 × 24 grid, 1.6 px strokes, rounded caps, and one lime detail per icon. 11 categories, accent and mono tones, inline fragments, HTML-safe `iconInline()` icons, tiles, badges, standalone SVGs, a sprite, and `assets/icons/index.json`.
- **Statistical charts**: line, area, bar, histogram, normal distribution with sigma bands, donut, progress bar, legend, and data table primitives.
- **Brand assets**: geometric N mark, monochrome mark, lockup, favicon, social preview, and brand board.
- **Embedded display type**: showcase and brand SVGs embed the Chakra Petch 600 Latin cut as a data URI, so display headings survive `<img>` and standalone use. `svg()` accepts a `fontFace` option for the same pattern.
- **Generator upgrades**: icons on nodes, service/person/metric node types, orthogonal routing from node borders, explicit ports and points, text wrapping, scoped SVG IDs, and better accessibility.
- **Animated connector grammar**: directional flow, structural draw-in, marching dashes and sequential node pulses, with an animated board in the gallery. `connector()` gains opt-in `animate` and `nodes` options; motion CSS is included by `svg()` and stops under `prefers-reduced-motion`.
- **Gallery**: rebuilt overview with showcases, type specimen, palette, quick start, and an interactive icon explorer with search, categories, size control, copy, and download.
- **Agent skill**: expanded canonical skill with 10 references and 9 templates, including charts, dashboards, data stories, timelines, and network maps.
- **Publishing scaffold**: CI, GitHub Pages workflow, issue and PR templates, contribution guide, code of conduct, security policy, editor config, git attributes, `.nvmrc`, `.nojekyll`, and `llms.txt`.
- **Documentation**: installation, usage, component library, icons, generator, quality, agent compatibility, and publishing guides.
- **Tests**: 19 tests covering icons, charts, connector motion, embedded font faces, unique IDs, marker scoping, edge routing, escaping, domain modules, and HTML output.

### Changed

- `barChart` moved to `src/svg/charts.js`; `dashboard.js` re-exports it for v1.1 compatibility.
- SVG documents now define tokens on the `svg` element instead of `:root`, avoiding global CSS leakage when inlined.
- Marker IDs are scoped per document, so multiple inline diagrams can share a page.
- `svg()` now emits `--dt-surface-raised`, `--dt-font-display`, and status tokens that were missing in v1.1.
- Connectors route between node borders rather than into node centres.
- Typography now uses **Chakra Petch** as the self-hosted display face (OFL 1.1, weights 500/600/700), with Space Grotesk and Arial fallbacks. Neurona is not bundled.
- Gallery is offline-friendly with system fallbacks, while optionally loading web fonts.
- README and skill now document icons, charts, branding, publishing, and licensing.

### Fixed

- Missing CSS variables in generated SVGs.
- Duplicate fixed SVG IDs (`dt-title`, `dt-desc`, `dt-arrow`) across inline diagrams.
- Connector auto-routing entering node interiors.
- Escaping gaps in chart labels and domain wrappers.
- Outdated gallery and example documentation.
- Mojibake in the organization example.
- Gallery contrast and heading hierarchy; both gallery pages now score 100 for Lighthouse accessibility, best practices, and SEO.

## 1.1.1

- Expanded SVG library with domain-specific organizational chart, flowchart, software architecture, and technical dashboard modules.
- Added KPI cards, status badges, sparklines, bar charts, service nodes, team/person cards, swimlanes, and boundaries.
- Added unified SVG exports and component library documentation.
- Added automated tests for all domain modules.

## 1.1.0

- Added reusable, dependency-free SVG primitives.
- Added JSON design tokens and expanded CSS custom properties.
- Added advanced organizational, workflow, and architecture templates.
- Added JSON-to-HTML/CSS/SVG generator and command-line interface.
- Added automated tests and example validation.
- Added responsive gallery.
- Added documented project-level skill locations for Claude Code, Codex, and OpenCode.
- Added AGENTS.md repository guidance.

## 1.0.0

- Initial Dark Technical visual guide, references, templates, and SVG examples.
