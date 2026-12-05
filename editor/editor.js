// GreenSystems — reference editor.
//
// A thin interface over three pure modules: the renderer draws the canvas from
// the specification, `src/editor/model.js` changes the specification, and
// `validateSpec` reports on it. The editor itself only keeps view state:
// selection, camera, the gesture in progress, and the interface language.
import { renderDiagram, buildSequence } from "../src/generator/render.js";
import { renderInteractive, slugify } from "../src/generator/interactive.js";
import { DEFAULT_STYLE, DEFAULT_VOLUME, soundOptions, soundSample, soundSettings, soundStyleIds, soundTimeline, styleTypes } from "../src/generator/sound.js";
import { soundEngine } from "../src/interactive/sound.js";
import { musicEngine } from "../src/interactive/music.js";
import { DEFAULT_MUSIC_VOLUME, FILE_MUSIC_GAIN, fileTrackName, isFileTrack, musicIds, musicOptions, musicSettings } from "../src/generator/music.js";
import {
  validateSpec, nodeTypes, edgePorts, chartKinds, iconVariants, textFontNames, textColorIds, textWeights,
  textAligns, textValigns, textMotionUnits, textEffectIds,
} from "../src/generator/validate.js";
import { layoutTree } from "../src/generator/layout.js";
import { exportFormats, fitToFormat, formatSlug, getFormat, getSocialFormat, socialFormats } from "../src/generator/formats.js";
import { createMp4 } from "../src/generator/mp4.js";
import { createZip } from "../src/generator/zip.js";
import { createGif, gifPalette } from "../src/generator/gif.js";
import { createPdf, rgbFromRgba } from "../src/generator/pdf.js";
import { iconInline, iconNames, iconCategories, findIcons } from "../src/svg/icons.js";
import { arrowheadShapes, backgroundOf, backgroundPatternIds, connectorMotions, connector, palette, svg as svgDocument, theme } from "../src/svg/components.js";
import { shapeCatalog, shapeDirections } from "../src/svg/shapes.js";
import { geometryIds } from "../src/svg/geometry.js";
import { illustrationCategories, illustrationNames, illustrationPorts, illustrationRegistry, illustrationsIn, illustrationsWithMotion } from "../src/svg/illustrations.js";
import { resolveMarks, textColors, textMotionDuration, textSentences, textWords } from "../src/svg/text.js";
import { fontFaceRule, fontsFor, getFont } from "../src/svg/fonts.js";
import { fileFontFamily } from "../src/svg/text.js";
import { cleanTheme, extractPalette, harmonize, pageColors, presetOf, themePresets } from "../src/svg/theme.js";
import * as M from "../src/editor/model.js";
import { getLang, labelOf, languages, nameOf, setLang, t, translatePage } from "./i18n.js";

const STORAGE = "greensystems-editor:spec";
/** "1" when the person wants an empty canvas on every visit: nothing is kept after leaving. */
const FRESH_STORE = "greensystems-editor:fresh";
const FORMAT_STORE = "greensystems-editor:format";
const SVG_NS = "http://www.w3.org/2000/svg";
/** Announcement templates in examples/templates/<lang>/, each a 9:16 story and a 1:1 post. */
const TEMPLATES = ["maintenance", "new-system", "phishing", "outage"];
const EXAMPLES = [
  "org-chart-interactive.json",
  "content-kit.json",
  "skill-presentation.json",
  "skill-presentation-en.json",
  "sheet-backgrounds.json",
  "sheets-deck.json",
  "org-chart-advanced.json",
  "flowchart-shapes.json",
  "architecture-advanced.json",
  "er-diagram.json",
  "terminal-windows.json",
];
const preset = (key) => `preset:${key}`;
const drawing = (name) => `art:${name}`;
const PALETTE = [
  ["text", ["text-heading", "text-subheading", "text-paragraph", "text-eyebrow", "text-animated", "text-typewriter"].map(preset)],
  ["geometry", geometryIds],
  ["basic", ["rect", "decision", "event", "database", "hexagon"]],
  ["cards", ["person", "service", "metric", "entity", "icon", "image"]],
  ...illustrationCategories.map((category) => [`art-${category.id}`, illustrationsIn(category.id).map(drawing)]),
  ["charts", ["chart-bar", "chart-line", "chart-area", "chart-donut", "chart-progress"].map(preset)],
  ["tables", ["table", "data-table", "matrix", "raci", "roster"]],
  ["connectors", null],
  ["flow", shapeCatalog.filter((shape) => shape.family === "flow").map((shape) => shape.id)],
  ["system", shapeCatalog.filter((shape) => shape.family === "system").map((shape) => shape.id)],
  ["notes", shapeCatalog.filter((shape) => ["annotation", "people"].includes(shape.family)).map((shape) => shape.id)],
  ["windows", ["window", "terminal"]],
];
/** Connection styles offered in the library. */
const CONNECTORS = [
  ["edge-flow", {}],
  ["edge-line", { arrow: false }],
  ["edge-dashed", { dashed: true }],
  ["edge-both", { arrow: "both" }],
  ["edge-async", { dashed: true, arrow: "open" }],
  ["edge-inherit", { arrow: "triangle-open" }],
  ["edge-compose", { arrow: "diamond" }],
  ["edge-aggregate", { arrow: "diamond-open" }],
  ["edge-er", { arrow: { start: "one-only", end: "one-many" } }],
  ["edge-blocked", { arrow: "cross", dashed: true }],
  ["edge-active", { accent: true, animate: "flow" }],
  ["edge-travel", { animate: "travel" }],
  ["edge-draw", { animate: "draw" }],
  ["edge-pulse", { accent: true, animate: "pulse" }],
];
const STYLE_KEYS = ["arrow", "dashed", "accent", "animate"];

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}
function svgEl(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}
const icon = (name, size = 16) => iconInline(name, { size, tone: "mono" });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const number = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
const clone = (value) => JSON.parse(JSON.stringify(value));

const host = $(".ed-canvas");
const stage = $(".ed-stage");
const inspector = $(".ed-inspector");
const menu = $(".ed-menu");

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE));
    if (saved && (Array.isArray(saved.nodes) || Array.isArray(saved.pages))) return saved;
  } catch (error) {
    // A broken or blocked store only means starting from the example.
  }
  return null;
}
function loadFormat() {
  try {
    const saved = window.localStorage.getItem(FORMAT_STORE);
    return getFormat(saved) ? saved : null;
  } catch (error) {
    return null;
  }
}

function freshOn() {
  try {
    return window.localStorage.getItem(FRESH_STORE) === "1";
  } catch (error) {
    return false;
  }
}
function forgetSaved() {
  try {
    window.localStorage.removeItem(STORAGE);
  } catch (error) {
    // Nothing stored, nothing to forget.
  }
}
// An empty canvas on every visit: forget the last design before reading it,
// and again when the page is left, so nothing stays in the browser.
const freshStart = freshOn();
if (freshStart) forgetSaved();
window.addEventListener("pagehide", () => {
  if (freshOn()) forgetSaved();
});
const history = M.createHistory(load() || (freshStart ? { ...M.emptySpec(), title: t("doc.untitled") } : M.emptySpec()));
const ui = {
  selection: new Set(),
  edge: null,
  view: null,
  snap: true,
  slide: null,
  page: 0,
  draft: null,
  gesture: null,
  wire: null,
  added: 0,
  playing: false,
  format: loadFormat(),
  connector: CONNECTORS[0],
  fitContent: true,
  words: { node: null, unit: "word", picked: new Set() },
};
// The history keeps whole documents; the canvas edits one sheet of it.
const docNow = () => history.current();
const pageNow = () => M.pageAt(history.current(), ui.page);
const current = () => ui.draft || pageNow();
const sheetLabel = (index) => M.pageName(docNow(), index) || t("sheets.default", { n: index + 1 });
const grid = () => (ui.snap ? M.GRID : 1);
const boxOf = (node) => ({
  x: number(node.x, 0),
  y: number(node.y, 0),
  w: Math.max(24, number(node.width, 180)),
  h: Math.max(24, number(node.height, 64)),
});
const nodeById = (id) => (current().nodes || []).find((node) => node.id === id);

function toast(message) {
  const note = $(".ed-toast");
  note.textContent = message;
  note.hidden = false;
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => { note.hidden = true; }, 2200);
}

/** Commit an edited sheet: write it back into the document. */
function commit(next) {
  commitDoc(M.setPage(docNow(), ui.page, next));
}
/** Commit a whole document (sheet operations, undo, opening a file). */
function commitDoc(doc) {
  ui.draft = null;
  history.push(doc);
  ui.page = clamp(ui.page, 0, M.pageCount(docNow()) - 1);
  try {
    window.localStorage.setItem(STORAGE, JSON.stringify(docNow()));
  } catch (error) {
    // Saving is a convenience; the editor works without it.
  }
  const ids = new Set((pageNow().nodes || []).map((node) => node.id));
  for (const id of [...ui.selection]) if (!ids.has(id)) ui.selection.delete(id);
  if (ui.edge !== null && !(pageNow().edges || [])[ui.edge]) ui.edge = null;
  renderAll();
}
function replace(spec) {
  history.reset(spec);
  ui.page = 0;
  ui.selection.clear();
  ui.edge = null;
  ui.slide = null;
  commitDoc(spec);
  fit();
}
/** Show sheet `index`: clear the selection and frame the sheet. */
function openPage(index) {
  ui.page = clamp(index, 0, M.pageCount(docNow()) - 1);
  ui.selection.clear();
  ui.edge = null;
  ui.slide = null;
  ui.draft = null;
  ui.view = null;
  renderAll();
  fit();
}

// ── Camera ────────────────────────────────────────────────────────────────
function stageSize() {
  const box = host.getBoundingClientRect();
  return { left: box.left, top: box.top, w: Math.max(1, box.width), h: Math.max(1, box.height) };
}
const scale = () => stageSize().w / ui.view.w;
/** Phones and narrow tablets: one panel at a time under the canvas, chosen in the dock. */
const PHONE = window.matchMedia("(max-width: 820px), (pointer: coarse) and (max-height: 520px)");
const TOUCH = window.matchMedia("(pointer: coarse)");
/** Centres the canvas on the selected node, at the same zoom (a small canvas on a phone). */
function revealSelection() {
  const node = nodeById([...ui.selection][0]);
  if (!node || !ui.view) return;
  const box = boxOf(node);
  const size = stageSize();
  const k = scale();
  applyView({ x: box.x + box.w / 2 - size.w / k / 2, y: box.y + box.h / 2 - size.h / k / 2, w: size.w / k, h: size.h / k });
}
function setPanel(name) {
  document.body.dataset.panel = name;
  for (const button of $$(".ed-dock [data-panel]")) button.setAttribute("aria-pressed", String(button.dataset.panel === name));
  // The arrow folds the open panel away and brings it back.
  const open = name !== "canvas";
  if (open) setPanel.last = name;
  const fold = $(".ed-dock__fold");
  if (fold) {
    const key = open ? "dock.collapse" : "dock.expand";
    fold.setAttribute("aria-expanded", String(open));
    fold.dataset.i18nAria = key;
    fold.dataset.i18nTitle = key;
    fold.setAttribute("aria-label", t(key));
    fold.title = t(key);
  }
}
function frame(box, pad) {
  const size = stageSize();
  const k = Math.min(size.w / (box.w + pad * 2), size.h / (box.h + pad * 2));
  return { x: box.x + box.w / 2 - size.w / 2 / k, y: box.y + box.h / 2 - size.h / 2 / k, w: size.w / k, h: size.h / k };
}
const pageView = () => frame({ x: 0, y: 0, w: number(current().width, 1100), h: number(current().height, 680) }, 40);
function applyView(view) {
  ui.view = view;
  const svg = stage.firstElementChild;
  if (svg) svg.setAttribute("viewBox", `${view.x.toFixed(2)} ${view.y.toFixed(2)} ${view.w.toFixed(2)} ${view.h.toFixed(2)}`);
  ui.k = scale();
  const zoom = $("[data-zoom]");
  if (zoom) zoom.textContent = `${Math.round(scale() * 100)}%`;
  drawOverlay();
}
function fit() {
  applyView(pageView());
}
function zoomAt(factor, clientX, clientY) {
  const size = stageSize();
  const k = scale();
  const next = clamp(k * factor, 0.1, 8);
  const px = (clientX ?? size.left + size.w / 2) - size.left;
  const py = (clientY ?? size.top + size.h / 2) - size.top;
  const ux = ui.view.x + px / k;
  const uy = ui.view.y + py / k;
  applyView({ x: ux - px / next, y: uy - py / next, w: size.w / next, h: size.h / next });
}
function toDiagram(clientX, clientY) {
  const size = stageSize();
  const k = scale();
  return { x: ui.view.x + (clientX - size.left) / k, y: ui.view.y + (clientY - size.top) / k };
}

// ── Canvas ────────────────────────────────────────────────────────────────
function renderCanvas() {
  const spec = current();
  stage.innerHTML = renderDiagram(ui.playing ? spec : M.staticSpec(spec), { interactive: true });
  const svg = stage.firstElementChild;
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  // A transparent sheet shows as a dashed outline over the editor's own grid.
  const page = svgEl("rect", { class: backgroundOf(spec.background).pattern === "none" ? "ed-page ed-page--clear" : "ed-page", x: 0, y: 0, width: number(spec.width, 1100), height: number(spec.height, 680) });
  const background = $(":scope > rect", svg);
  if (background) background.after(page);
  for (const edge of $$("[data-edge]", svg)) {
    const line = $("polyline", edge);
    if (line) edge.append(svgEl("polyline", { class: "ed-hit", points: line.getAttribute("points") }));
  }
  // Text and free-standing lines are hard to grab by their glyphs alone.
  for (const nodeEl of $$("[data-node]", svg)) {
    const node = nodeById(nodeEl.getAttribute("data-node"));
    if (node && ["text", "line-arrow", "icon"].includes(node.type)) {
      const box = boxOf(node);
      nodeEl.prepend(svgEl("rect", { class: "ed-grab", x: box.x, y: box.y, width: box.w, height: box.h }));
    }
  }
  svg.append(svgEl("g", { class: "ed-overlay" }));
  if (!ui.view) ui.view = pageView();
  applyView(ui.view);
}

function drawOverlay() {
  const svg = stage.firstElementChild;
  const overlay = svg && $(".ed-overlay", svg);
  if (!overlay) return;
  const spec = current();
  const unit = 1 / scale();
  overlay.replaceChildren();
  const slide = ui.slide !== null ? (spec.slides || [])[ui.slide] : null;
  if (slide) {
    for (const id of slide.focus || []) {
      const node = nodeById(id);
      if (!node || ui.selection.has(id)) continue;
      const box = boxOf(node);
      overlay.append(svgEl("rect", { class: "ed-select ed-select--focus", x: box.x - 6, y: box.y - 6, width: box.w + 12, height: box.h + 12, rx: 10 }));
    }
  }
  if (ui.edge !== null) {
    const line = $(`[data-edge="${ui.edge}"] polyline`, svg);
    if (line) overlay.append(svgEl("polyline", { class: "ed-edge-select", points: line.getAttribute("points") }));
  }
  for (const id of ui.selection) {
    const node = nodeById(id);
    if (!node) continue;
    const box = boxOf(node);
    overlay.append(svgEl("rect", { class: "ed-select", x: box.x - 4, y: box.y - 4, width: box.w + 8, height: box.h + 8, rx: 10 }));
  }
  if (ui.selection.size === 1 && !ui.wire) {
    const box = boxOf(nodeById([...ui.selection][0]) || {});
    // Fingers need bigger handles than a mouse.
    const big = TOUCH.matches ? 1.9 : 1;
    const size = 9 * big * unit;
    overlay.append(
      svgEl("rect", { class: "ed-handle ed-handle--resize", "data-handle": "resize", x: box.x + box.w + 4 - size / 2, y: box.y + box.h + 4 - size / 2, width: size, height: size, rx: 2 * unit }),
      svgEl("circle", { class: "ed-handle ed-handle--connect", "data-handle": "connect", cx: box.x + box.w + (18 + 10 * (big - 1)) * unit, cy: box.y + box.h / 2, r: 6 * big * unit }),
    );
  }
  if (ui.wire) overlay.append(svgEl("path", { class: "ed-wire", d: `M${ui.wire.from.x} ${ui.wire.from.y} L${ui.wire.to.x} ${ui.wire.to.y}` }));
}

// ── Playback: run the animations once on the canvas ───────────────────────
function motionLength(spec) {
  const nodes = spec.nodes || [];
  const edges = spec.edges || [];
  const sequence = buildSequence(nodes, edges, spec.motion);
  let end = 0;
  let loops = false;
  for (const node of nodes) {
    const base = number(node.delay, sequence ? sequence.nodeDelay(node.id) : 0);
    const own = number(node.duration, 0) > 0 ? number(node.duration, 0) : null;
    if (sequence || node.animate === "reveal") end = Math.max(end, base + (own ?? 0.7));
    if (node.textMotion) end = Math.max(end, base + textMotionDuration(node.label, node.textMotion));
    if (node.typing) end = Math.max(end, base + 5);
    if (node.draw) end = Math.max(end, base + (own ?? 1.8));
    if (node.live) loops = true;
  }
  for (const edge of edges) {
    if (!edge.animate && !sequence) continue;
    if (["flow", "dash", "pulse", "travel", "node"].includes(edge.animate)) loops = true;
    end = Math.max(end, number(edge.delay, 0) + number(edge.duration, 4.6));
  }
  return loops ? Math.max(end, 4) : end;
}
// Motion sounds (off by default; the document's "sound" turns them on) play
// with the animations, made in code with Web Audio.
const sounds = soundEngine();
// Background music (off by default; the document's "music" picks a track),
// composed in code too: it plays under Play, fading out at the end.
const tunes = musicEngine();
/**
 * Plays the document's music `choice` ({ track, volume }): a built-in track
 * from the engine, or the user's own file (see "Music added from a file").
 * Takes the engine's options (length, context, destination, at) and returns { stop }.
 */
function playTune(choice, options = {}) {
  if (!choice) return { stop() {} };
  if (isFileTrack(choice.track)) return playFileTune(fileTrackName(choice.track), { volume: choice.volume, ...options });
  return tunes.play(choice.track, { volume: choice.volume, ...options });
}
/** The name shown for a track: the list's word, or the file's name. */
const trackLabel = (track) => fileTrackName(track) || t(`music.${track}`);
function stopTune() {
  if (play.tune) play.tune.stop();
  play.tune = null;
  window.clearTimeout(stopTune.timer);
}
function play() {
  audioSessionPlayback();
  const spec = pageNow();
  const length = motionLength(spec);
  if (!length) return toast(t("toast.noMotion"));
  ui.playing = true;
  renderCanvas();
  if (play.sound) play.sound.stop();
  stopTune();
  const timeline = soundTimeline(spec);
  play.sound = timeline ? sounds.play(timeline, { volume: timeline.volume }) : null;
  const tune = musicOptions(spec);
  if (tune) play.tune = playTune(tune, { length: length + 0.8 });
  window.clearTimeout(play.timer);
  play.timer = window.setTimeout(() => {
    ui.playing = false;
    play.sound = null;
    renderCanvas();
  }, (length + 0.8) * 1000);
}
/** Twelve seconds of the document's music track, to choose one by ear; again stops it. */
function listenMusic() {
  audioSessionPlayback();
  if (play.tune) return stopTune();
  const choice = musicSettings(docNow());
  if (!choice) return toast(t("toast.noMusic"));
  const name = fileTrackName(choice.track);
  if (name && !fileTunes.has(name)) return toast(t("toast.musicMissing", { name }));
  play.tune = playTune({ track: choice.track, volume: choice.volume || DEFAULT_MUSIC_VOLUME }, { length: 12 });
  stopTune.timer = window.setTimeout(() => { play.tune = null; }, 12500);
  toast(t("toast.music", { track: trackLabel(choice.track) }));
}
/** Every kind of sound once, in the document's style: to choose one by ear. */
function listen() {
  audioSessionPlayback();
  if (play.sound) play.sound.stop();
  const { volume, style, typing } = soundSettings(docNow());
  const sample = soundSample(style, volume || DEFAULT_VOLUME, typing);
  play.sound = sounds.play(sample, { volume: sample.volume });
  toast(t("toast.listen", { style: t(`snd.${style}`) }));
}

// ── Inspector ─────────────────────────────────────────────────────────────
// Terminal lines keep their colour as a prefix: see M.formatTerminal.
const terminalText = (lines) => M.formatTerminal(lines);
const parseTerminal = (text) => M.parseTerminal(text);

/** The text styles of the library, to restyle the selected text. */
function textStyleBlock(node) {
  const block = el("section", "ed-tstyle");
  block.append(el("span", "ed-label", t("tstyle.title")));
  const active = M.textStyleOf(node);
  const list = el("div", "ed-shapes");
  for (const key of M.textStyleKeys) {
    const button = el("button", "ed-shape");
    button.type = "button";
    button.dataset.textStyle = key;
    button.title = nameOf(key);
    button.setAttribute("aria-pressed", String(active === key));
    button.append(art(thumbnail(`preset:${key}`)), el("span", "ed-shape__name", nameOf(key)));
    list.append(button);
  }
  block.append(list, el("p", "ed-hint ed-hint--small", t("tstyle.hint")));
  return block;
}

/** The ports of a switch, router, PoE injector or wall jack, laid out as on the device: picked ones blink. */
function portsBlock(node) {
  const layout = illustrationPorts(node.art);
  const picked = new Set(Array.isArray(node.ports) ? node.ports : []);
  const block = el("section", "ed-ports");
  block.append(el("span", "ed-label", t("ports.title")));
  const grid = el("div", "ed-ports__grid");
  grid.style.gridTemplateColumns = `repeat(${layout.columns}, minmax(0, 1fr))`;
  for (let row = 0; row < layout.rows; row += 1) {
    for (let column = 0; column < layout.columns; column += 1) {
      const number = layout.rows === 2 ? column * 2 + row + 1 : column + 1;
      const button = el("button", "ed-port", String(number));
      button.type = "button";
      button.dataset.port = String(number);
      button.title = t("ports.one", { n: number });
      button.setAttribute("aria-pressed", String(picked.has(number)));
      grid.append(button);
    }
  }
  const actions = el("div", "ed-ports__actions");
  for (const value of ["all", "none"]) {
    const button = el("button", "ed-chip", t(`ports.${value}`));
    button.type = "button";
    button.dataset.ports = value;
    actions.append(button);
  }
  block.append(grid, actions, el("p", "ed-hint ed-hint--small", t("ports.hint")));
  return block;
}

/** One row per output line with its colour: normal, accent, strong or muted. */
function terminalBlock(node) {
  const block = el("section", "ed-term");
  block.append(el("span", "ed-label", t("term.title")));
  const colour = { output: paletteHex("lineStrong"), accent: paletteHex("accent"), strong: paletteHex("text"), muted: paletteHex("line") };
  let rows = 0;
  (node.lines || []).forEach((line, index) => {
    if (line && typeof line === "object" && (line.command !== undefined || line.banner !== undefined)) return;
    const text = typeof line === "string" ? line : (line && line.text) || "";
    const tone = line && typeof line === "object" && M.terminalLineTones.includes(line.tone) ? line.tone : "output";
    const row = el("div", "ed-term__row");
    const sample = el("span", "ed-term__text", text || " ");
    sample.style.color = colour[tone];
    sample.title = text;
    const tones = el("div", "ed-term__tones");
    tones.setAttribute("role", "group");
    tones.setAttribute("aria-label", text);
    for (const value of M.terminalLineTones) {
      const button = el("button", "ed-term__tone");
      button.type = "button";
      button.dataset.termLine = String(index);
      button.dataset.termTone = value;
      button.title = t(`term.${value}`);
      button.setAttribute("aria-label", `${t(`term.${value}`)}: ${text}`);
      button.setAttribute("aria-pressed", String(tone === value));
      const dot = el("span", "ed-term__dot");
      dot.style.background = colour[value];
      button.append(dot);
      tones.append(button);
    }
    row.append(sample, tones);
    block.append(row);
    rows += 1;
  });
  if (!rows) block.append(el("p", "ed-hint ed-hint--small", t("term.none")));
  block.append(el("p", "ed-hint ed-hint--small", t("term.hint")));
  return block;
}

/** Read any accepted `arrow` value as a head shape and where it sits. */
function arrowParts(arrow) {
  if (arrow === false || arrow === "none") return { shape: "triangle", at: "none" };
  if (arrow === undefined || arrow === null || arrow === true) return { shape: "triangle", at: "end" };
  if (typeof arrow === "string") {
    if (["both", "start", "end"].includes(arrow)) return { shape: "triangle", at: arrow };
    return { shape: arrowheadShapes.includes(arrow) ? arrow : "triangle", at: "end" };
  }
  if ("start" in arrow || "end" in arrow) {
    if (arrow.start && arrow.end) return { shape: arrow.end, at: "both" };
    if (arrow.start) return { shape: arrow.start, at: "start" };
    if (arrow.end) return { shape: arrow.end, at: "end" };
    return { shape: "triangle", at: "none" };
  }
  return { shape: arrow.shape || "triangle", at: arrow.at || "end" };
}
function arrowValue(shape, at) {
  if (at === "none") return false;
  if (at === "end") return shape === "triangle" ? undefined : shape;
  if (shape === "triangle") return at;
  return { shape, at };
}

const options = (values, label) => values.map((value) => [String(value), label(value)]);
const weightName = { 400: "opt.regular", 500: "opt.medium", 600: "opt.semibold", 700: "opt.bold" };
const unitName = { word: "opt.byWord", sentence: "opt.bySentence", line: "opt.byLine", letter: "opt.byLetter" };
const alignName = { start: "opt.textStart", middle: "opt.textMiddle", end: "opt.textEnd" };
const paletteName = (id) => (palette.find((item) => item.id === id) || {}).name || id;
/** A palette colour as this document paints it: its own palette first. */
function paletteHex(id) {
  const own = cleanTheme(docNow().theme);
  return (own && own[id]) || (palette.find((item) => item.id === id) || {}).hex || id;
}

/** Palette colours a neon connection can glow in (`neon`). */
const NEON_COLORS = ["accent", "accentSecondary", "text", "lineStrong"];
/** Node types whose text size can change (`textScale`). */
const TEXT_SCALED = ["rect", "chart", "data-table", "matrix", "raci", "roster", "table", "window", "terminal"];
function nodeFields(node) {
  const type = node.type || "rect";
  const typeOptions = nodeTypes.map((item) => [item, nameOf(item)]).sort((a, b) => a[1].localeCompare(b[1], getLang()));
  const fields = [];
  if (type === "text") {
    fields.push([t("f.text"), "label", node.label || "", { type: "textarea" }]);
  } else {
    fields.push([t("f.label"), "label", node.label || ""]);
    if (type === "illustration") {
      if ((illustrationRegistry[node.art] || {}).slot) fields.push([t("f.artText"), "subtitle", node.subtitle || ""]);
    } else if (!["line-arrow", "icon"].includes(type)) fields.push([t("f.subtitle"), "subtitle", node.subtitle || ""]);
  }
  if (type === "service") fields.push([t("f.technology"), "technology", node.technology || ""]);
  fields.push([t("f.type"), "type", type, { type: "select", options: typeOptions }]);
  if (!["text", "line-arrow", "chart", "data-table", "matrix", "raci", "roster", "illustration"].includes(type)) {
    fields.push([t("f.icon"), "icon", node.icon || "", { list: "ed-icons" }]);
  }
  if (type !== "text") fields.push([t("f.accent"), "accent", Boolean(node.accent), { type: "checkbox" }]);

  if (type === "text") {
    const motion = typeof node.textMotion === "string" ? { by: node.textMotion } : node.textMotion || {};
    fields.push(
      ["custom", "textStyle"],
      [t("f.size"), "size", number(node.size, 18), { type: "number", half: true, min: 6 }],
      [t("f.weight"), "weight", String(node.weight || 500), { type: "select", half: true, options: options(textWeights, (value) => t(weightName[value])) }],
      [t("f.font"), "font", node.font || "body", { type: "select", options: fontOptions(node) }],
      [t("f.color"), "color", node.color || "text", { type: "select", half: true, options: options(textColorIds, paletteName) }],
      [t("f.align"), "align", node.align || "start", { type: "select", half: true, options: options(textAligns, (value) => t(alignName[value])) }],
      [t("f.valign"), "valign", node.valign || "top", { type: "select", half: true, options: options(textValigns, (value) => t(`opt.${value}`)) }],
      [t("f.lineHeight"), "lineHeight", number(node.lineHeight, 1.3), { type: "number", half: true, min: 0.8, step: 0.05 }],
      [t("f.tracking"), "tracking", number(node.tracking, 0), { type: "number", half: true, step: 0.01 }],
      [t("f.uppercase"), "uppercase", Boolean(node.uppercase), { type: "checkbox" }],
      ["rule"],
      ["custom", "words"],
      ["rule"],
      [t("f.motionBy"), "motion-by", motion.by || "", { type: "select", options: [["", t("opt.none")], ...options(textMotionUnits, (value) => t(unitName[value]))] }],
    );
    if (motion.by) {
      fields.push(
        [t("f.motionEffect"), "motion-effect", motion.effect || (motion.by === "letter" ? "type" : "fade"), { type: "select", options: options(textEffectIds, (value) => t(`effect.${value}`)) }],
        ...(motion.effect === "mask" || motion.effect === "marquee" ? [] : [[t("f.motionStep"), "motion-step", number(motion.step, { word: 0.12, sentence: 0.7, line: 0.4, letter: 0.035 }[motion.by]), { type: "number", half: true, min: 0.01, step: 0.01 }]]),
        [t("f.delay"), "motion-delay", number(motion.delay, 0), { type: "number", half: true, min: 0, step: 0.1 }],
        [t(motion.effect === "marquee" ? "f.marqueeLoop" : "f.duration"), "motion-duration", motion.duration ?? "", { type: "number", half: true, min: 0, step: 0.1, placeholder: t("opt.auto") }],
      );
    }
  }
  if (type === "icon") {
    fields.push(
      [t("f.variant"), "variant", node.variant || "tile", { type: "select", options: options(iconVariants, (value) => t(`opt.${value}`)) }],
      [t("f.caption"), "caption", Boolean(node.caption), { type: "checkbox" }],
    );
  }
  if (type === "illustration") {
    fields.push(
      [t("f.art"), "art", node.art || "monitor", { type: "select", options: illustrationNames.map((name) => [name, artName(name)]) }],
      [t("f.captionArt"), "caption", Boolean(node.caption), { type: "checkbox" }],
      [t("f.draw"), "draw", Boolean(node.draw), { type: "checkbox" }],
      ...(illustrationsWithMotion.includes(node.art) ? [[t("f.live"), "live", Boolean(node.live), { type: "checkbox" }]] : []),
    );
    if (illustrationPorts(node.art)) fields.push(["custom", "ports"]);
  }
  if (type === "image") {
    fields.push(
      [t("f.fit"), "fit", node.fit || "contain", { type: "select", options: [["contain", t("opt.contain")], ["cover", t("opt.cover")]] }],
      [t("f.border"), "border", Boolean(node.border), { type: "checkbox" }],
    );
  }
  if (type === "chart") {
    const kind = node.chart || "bar";
    fields.push(
      [t("f.chart"), "chart", kind, { type: "select", options: options(chartKinds, (value) => t(`chart.${value}`)) }],
      [t("f.values"), "values", M.formatValues(node.values), { type: "textarea", kind: "values" }],
      [t("f.labels"), "labels", M.formatList(node.labels), { kind: "list" }],
    );
    if (kind === "progress") fields.push([t("f.max"), "max", number(node.max, 100), { type: "number", min: 0 }]);
    if (kind === "donut") fields.push([t("f.center"), "center", node.center === undefined ? "" : String(node.center)]);
  }
  if (["data-table", "matrix", "raci"].includes(type)) {
    const hint = type === "matrix" ? "f.gridMatrix" : type === "raci" ? "f.gridRaci" : "f.grid";
    fields.push([t(hint), "grid", M.formatGrid(node.columns, node.data), { type: "textarea", kind: "grid", tall: true }]);
    if (type === "matrix") fields.push([t("f.highlight"), "highlight", Number.isInteger(node.highlight) ? node.highlight + 1 : 0, { type: "number", min: 0 }]);
    if (type === "raci") fields.push([t("f.legend"), "legend", Boolean(node.legend), { type: "checkbox" }]);
  }
  if (type === "roster") fields.push([t("f.people"), "people", M.formatPeople(node.people), { type: "textarea", kind: "people", tall: true }]);
  if (type === "window" || type === "terminal") fields.push([t("f.system"), "os", node.os || "macos", { type: "select", options: [["macos", "macOS"], ["windows", "Windows"]] }]);
  if (type === "terminal") {
    fields.push([t("f.lines"), "lines", terminalText(node.lines), { type: "textarea", kind: "terminal" }]);
    fields.push(["custom", "terminal"]);
    fields.push([t("f.typing"), "typing", Boolean(node.typing), { type: "checkbox" }]);
  }
  if (type === "table") fields.push([t("f.rows"), "rows", M.formatDetails(node.rows), { type: "textarea", kind: "details" }]);
  if (["chart", "data-table", "matrix", "raci", "roster", "table"].includes(type)) fields.push([t("f.grow"), "grow", Boolean(node.grow), { type: "checkbox" }]);
  if (TEXT_SCALED.includes(type)) fields.push([t("f.textScale"), "textScale", Math.round(number(node.textScale, 1) * 100), { type: "number", min: 50, step: 10 }]);
  if (type === "block-arrow" || type === "line-arrow") {
    fields.push([t("f.direction"), "direction", node.direction || "right", { type: "select", options: options(shapeDirections, (value) => (value === "both" ? t("opt.both") : t(`opt.${value}`))) }]);
  }
  if (type === "bracket") fields.push([t("f.side"), "side", node.side || "left", { type: "select", options: [["left", t("opt.left")], ["right", t("opt.right")]] }]);
  fields.push(
    ["rule"],
    [t("f.reveal"), "animate", node.animate === "reveal", { type: "checkbox" }],
    [t("f.delay"), "delay", number(node.delay, 0), { type: "number", half: true, min: 0, step: 0.1 }],
    [t("f.duration"), "duration", node.duration ?? "", { type: "number", half: true, min: 0, step: 0.1, placeholder: t("opt.auto") }],
    ...(soundOptions(docNow()) ? [[t("f.elementSound"), "sound", node.sound !== false, { type: "checkbox" }]] : []),
    ["rule"],
    [t("f.info"), "info", node.info || "", { type: "textarea" }],
    [t("f.details"), "details", M.formatDetails(node.details), { type: "textarea", kind: "details" }],
    [t("f.link"), "href", node.href || "", { placeholder: "https://" }],
    ["rule"],
    ["X", "x", number(node.x, 0), { type: "number", half: true }],
    ["Y", "y", number(node.y, 0), { type: "number", half: true }],
    [t("f.width"), "width", boxOf(node).w, { type: "number", half: true, min: 24 }],
    [t("f.height"), "height", boxOf(node).h, { type: "number", half: true, min: 24 }],
    [t("f.id"), "id", node.id],
  );
  return fields;
}

function inspectorModel() {
  const spec = current();
  if (ui.edge !== null && (spec.edges || [])[ui.edge]) {
    const edge = spec.edges[ui.edge];
    const head = arrowParts(edge.arrow);
    return {
      scope: "edge",
      id: String(ui.edge),
      heading: t("insp.connection"),
      hint: `${(nodeById(edge.from) || {}).label || edge.from} → ${(nodeById(edge.to) || {}).label || edge.to}`,
      fields: [
        [t("f.label"), "label", edge.label || ""],
        [t("f.info"), "info", edge.info || "", { type: "textarea" }],
        [t("f.arrow"), "arrow", head.shape, { type: "select", half: true, options: arrowheadShapes.map((shape) => [shape, nameOf(`head-${shape}`, shape.replace(/-/g, " "))]) }],
        [t("f.arrowAt"), "arrowAt", head.at, { type: "select", half: true, options: [["end", t("opt.end")], ["start", t("opt.start")], ["both", t("opt.both")], ["none", t("opt.none")]] }],
        [t("f.motion"), "animate", edge.animate || "", { type: "select", options: [["", t("opt.none")], ...connectorMotions.map((motion) => [motion.id, nameOf(`motion-${motion.id}`, motion.label)])] }],
        [t("f.delay"), "delay", number(edge.delay, 0), { type: "number", half: true, min: 0, step: 0.1 }],
        [t("f.duration"), "duration", edge.duration ?? "", { type: "number", half: true, min: 0, step: 0.1, placeholder: t("opt.auto") }],
        [t("f.thickness"), "thickness", edge.thickness ?? "", { type: "number", half: true, min: 0.5, max: 12, step: 0.5, placeholder: edge.neon ? "2.4" : edge.accent ? "2" : "1.6" }],
        [t("f.neon"), "neon", edge.neon === true ? "accent" : edge.neon || "", { type: "select", half: true, options: [["", t("opt.none")], ...NEON_COLORS.map((id) => [id, paletteName(id)])] }],
        [t("f.textScale"), "textScale", Math.round(number(edge.textScale, 1) * 100), { type: "number", min: 50, step: 10 }],
        [t("f.fromPort"), "fromPort", edge.fromPort || "auto", { type: "select", options: edgePorts.map((port) => [port, port === "auto" ? t("opt.auto") : t(`opt.${port}`)]), half: true }],
        [t("f.toPort"), "toPort", edge.toPort || "auto", { type: "select", options: edgePorts.map((port) => [port, port === "auto" ? t("opt.auto") : t(`opt.${port}`)]), half: true }],
        [t("f.dashed"), "dashed", Boolean(edge.dashed), { type: "checkbox" }],
        [t("f.edgeAccent"), "accent", Boolean(edge.accent), { type: "checkbox" }],
        ...(soundOptions(docNow()) ? [[t("f.elementSound"), "sound", edge.sound !== false, { type: "checkbox" }]] : []),
      ],
      actions: [["play", "start", t("act.play")], ["delete", "trash", t("act.deleteEdge")]],
    };
  }
  if (ui.selection.size === 1) {
    const node = nodeById([...ui.selection][0]);
    return {
      scope: "node",
      id: node.id,
      heading: nameOf(node.type || "rect"),
      hint: "",
      fields: nodeFields(node),
      actions: [
        ...(node.type === "image" ? [["image-replace", "refresh", t("act.imageReplace")], ["image-palette", "sparkles", t("act.imagePalette")]] : []),
        ["play", "start", t("act.play")], ["report", "org-chart", t("act.report")], ["duplicate", "copy", t("act.duplicate")], ["delete", "trash", t("act.delete")],
      ],
    };
  }
  if (ui.selection.size > 1) {
    return {
      scope: "many",
      id: [...ui.selection].join(","),
      heading: t("insp.nodes", { n: ui.selection.size }),
      hint: t("insp.manyHint"),
      fields: [],
      actions: [["slide", "list", t("act.slide")], ["duplicate", "copy", t("act.duplicate")], ["delete", "trash", t("act.delete")]],
    };
  }
  const presentation = spec.presentation || {};
  const width = number(spec.width, 1100);
  const height = number(spec.height, 680);
  const page = exportFormats.find((format) => format.width === width && format.height === height);
  const paged = M.isPaged(docNow());
  const sheets = M.pageCount(docNow());
  return {
    scope: "diagram",
    id: `diagram:${ui.page}`,
    heading: t("insp.diagram"),
    hint: t("insp.diagramHint"),
    fields: [
      [t("f.title"), "title", spec.title || ""],
      [t("f.description"), "description", spec.description || "", { type: "textarea" }],
      ["rule"],
      [t("f.sheetName", { n: ui.page + 1, total: sheets }), "sheetName", paged ? M.pageName(docNow(), ui.page) || "" : "", { placeholder: sheetLabel(ui.page) }],
      [t("f.page"), "page", page ? page.id : "", { type: "select", options: [["", t("opt.custom")], ...exportFormats.map((format) => [format.id, `${format.id} · ${nameOf(`format-${format.id}`, format.label)} · ${format.width}×${format.height}`])] }],
      [t("f.width"), "width", width, { type: "number", half: true, min: 200 }],
      [t("f.height"), "height", height, { type: "number", half: true, min: 200 }],
      [t("f.lang"), "lang", spec.lang || "en", { type: "select", options: [["en", "English"], ["es", "Español"]] }],
      [t("f.background"), "background", backgroundOf(spec.background).pattern, { type: "select", half: Boolean(backgroundOf(spec.background).size), options: backgroundPatternIds.map((id) => [id, t(`bg.${id}`)]) }],
      ...(backgroundOf(spec.background).size ? [[t("f.backgroundSize"), "backgroundSize", backgroundOf(spec.background).size, { type: "number", half: true, min: 8, max: 200, step: 4 }]] : []),
      ["rule"],
      [t("f.build"), "motion", Boolean(spec.motion), { type: "checkbox" }],
      [t("f.progressive"), "progressive", Boolean(presentation.progressive), { type: "checkbox" }],
      [t("f.loop"), "loop", Boolean(presentation.loop), { type: "checkbox" }],
      [t("f.autoplay"), "autoplay", number(presentation.autoplay, 0), { type: "number", min: 0 }],
      [t("f.presentationAnimate"), "presentationAnimate", presentation.animate !== false, { type: "checkbox" }],
      [t("f.videoDuration"), "videoDuration", spec.videoDuration ?? "", { type: "number", min: 0, step: 1, placeholder: t("f.videoAuto", { s: Math.round(Math.min(60, Math.max(3, motionLength(spec) + 1.2))) }) }],
      [t("f.sound"), "sound", Boolean(soundOptions(spec)), { type: "checkbox" }],
      [t("f.soundStyle"), "soundStyle", soundSettings(spec).style, { type: "select", options: soundStyleIds.map((id) => [id, t(`snd.${id}`) + (styleTypes(id) ? "" : t("snd.noTyping"))]) }],
      [t("f.soundVolume"), "soundVolume", Math.round(soundVolumeOf(spec) * 100), { type: "number", min: 0, max: 100, step: 10 }],
      [t("f.soundTyping"), "soundTyping", soundSettings(spec).typing, { type: "checkbox" }],
      [t("f.music"), "music", musicSettings(spec) ? musicSettings(spec).track : "", { type: "select", options: musicChoices(spec) }],
      [t("f.musicVolume"), "musicVolume", Math.round((musicSettings(spec) ? musicSettings(spec).volume : DEFAULT_MUSIC_VOLUME) * 100), { type: "number", min: 0, max: 100, step: 10 }],
      ["rule"],
      ["custom", "palette"],
    ],
    actions: [
      ["play", "start", t("act.play")],
      ["listen", "waveform", t("act.listen")],
      ["listen-music", "headset", t("act.listenMusic")],
      ["sheet-add", "plus", t("sheets.add")],
      ["sheet-duplicate", "copy", t("sheets.duplicate")],
      ...(paged ? [
        ["sheet-left", "arrow-left", t("sheets.left")],
        ["sheet-right", "arrow-right", t("sheets.right")],
        ["sheet-delete", "trash", t("sheets.delete")],
      ] : []),
    ],
  };
}

function control(label, key, value, opts = {}) {
  const type = opts.type || "text";
  if (type === "checkbox") {
    const wrap = el("label", "ed-check");
    const input = el("input");
    input.type = "checkbox";
    input.checked = Boolean(value);
    input.dataset.key = key;
    wrap.append(input, el("span", null, label));
    return wrap;
  }
  const wrap = el("label", "ed-field");
  wrap.append(el("span", null, label));
  let input;
  if (type === "select") {
    input = el("select", "ed-input");
    for (const [optionValue, optionLabel] of opts.options) {
      const option = el("option", null, optionLabel);
      option.value = optionValue;
      input.append(option);
    }
  } else if (type === "textarea") {
    input = el("textarea", `ed-input${opts.tall ? " ed-input--tall" : ""}`);
    input.spellcheck = false;
  } else {
    input = el("input", "ed-input");
    input.type = type;
    input.spellcheck = false;
    if (opts.list) input.setAttribute("list", opts.list);
    if (opts.placeholder) input.placeholder = opts.placeholder;
    if (opts.min !== undefined) input.min = String(opts.min);
    if (opts.max !== undefined) input.max = String(opts.max);
    if (opts.step !== undefined) input.step = String(opts.step);
  }
  input.value = String(value ?? "");
  input.dataset.key = key;
  if (opts.kind) input.dataset.kind = opts.kind;
  wrap.append(input);
  return wrap;
}

// Colour and weight by word or sentence, for text nodes.
function wordsBlock(node) {
  if (ui.words.node !== node.id) ui.words = { node: node.id, unit: ui.words.unit, picked: new Set() };
  const unit = ui.words.unit;
  const block = el("section", "ed-words");
  block.append(el("span", "ed-label", t("words.title")));
  const seg = el("div", "ed-seg");
  for (const value of ["word", "sentence"]) {
    const button = el("button", "ed-seg__btn", t(`words.${value}`));
    button.type = "button";
    button.dataset.wordsUnit = value;
    button.setAttribute("aria-pressed", String(unit === value));
    seg.append(button);
  }
  block.append(seg);
  const words = textWords(node.label);
  const styles = resolveMarks(words, node.marks);
  const chips = el("div", "ed-chips");
  const units = unit === "word" ? words.map((word) => word.text) : textSentences(node.label);
  units.forEach((label, index) => {
    const chip = el("button", "ed-chip", label);
    chip.type = "button";
    chip.dataset.chip = String(index);
    chip.setAttribute("aria-pressed", String(ui.words.picked.has(index)));
    const style = unit === "word" ? styles[index] : styles[words.findIndex((word) => word.sentence === index)] || {};
    if (style.color) chip.style.color = textColors[style.color] ? paletteHex(style.color) : style.color;
    if (style.weight) chip.style.fontWeight = String(style.weight);
    chips.append(chip);
  });
  block.append(chips);
  const swatches = el("div", "ed-swatches");
  for (const item of palette) {
    const swatch = el("button", "ed-swatch");
    swatch.type = "button";
    swatch.dataset.swatch = item.id;
    swatch.title = item.name;
    swatch.setAttribute("aria-label", item.name);
    swatch.style.background = paletteHex(item.id);
    swatches.append(swatch);
  }
  block.append(swatches);
  const row = el("div", "ed-words__row");
  const weight = el("select", "ed-input");
  weight.dataset.wordsWeight = "";
  weight.setAttribute("aria-label", t("words.weight"));
  for (const [value, label] of [["", t("opt.keep")], ...textWeights.map((value) => [String(value), t(weightName[value])])]) {
    const option = el("option", null, label);
    option.value = value;
    weight.append(option);
  }
  const all = el("button", "ed-btn ed-btn--text", t("words.all"));
  all.type = "button";
  all.dataset.wordsAll = "";
  const clear = el("button", "ed-btn ed-btn--text", t("words.clear"));
  clear.type = "button";
  clear.dataset.wordsClear = "";
  row.append(weight, all, clear);
  block.append(row, el("p", "ed-hint", t("words.hint")));
  return block;
}

// ── Palette of the document being edited ─────────────────────────────────
// A theme recolours the diagram only; the editor keeps its own colours.
let extracted = [];
let paletteSource = { accent: null, secondary: null };
function paletteBlock() {
  const own = cleanTheme(docNow().theme) || {};
  const block = el("section", "ed-palette");
  block.append(el("span", "ed-label", t("pal.title")));
  const seg = el("div", "ed-seg");
  for (const mode of ["dark", "light"]) {
    const button = el("button", "ed-seg__btn", t(`pal.${mode}`));
    button.type = "button";
    button.dataset.themeMode = mode;
    button.setAttribute("aria-pressed", String((own.mode || "dark") === mode));
    seg.append(button);
  }
  block.append(seg);
  // Ready-made palettes keep their colours exact in both modes.
  const active = presetOf(own);
  const presets = el("div", "ed-presets");
  presets.setAttribute("role", "group");
  presets.setAttribute("aria-label", t("pal.presets"));
  for (const preset of themePresets) {
    const button = el("button", "ed-preset");
    button.type = "button";
    button.dataset.themePreset = preset.id;
    button.setAttribute("aria-pressed", String(Boolean(active && active.preset.id === preset.id)));
    for (const colour of preset.colors) {
      const dot = el("span", "ed-preset__dot");
      dot.style.background = colour;
      button.append(dot);
    }
    button.append(el("span", null, t(`pal.preset.${preset.id}`)));
    presets.append(button);
  }
  block.append(el("span", "ed-label", t("pal.presets")), presets);
  const grid = el("div", "ed-palette__grid");
  for (const item of palette) {
    const wrap = el("label", "ed-palette__item");
    const input = el("input", "ed-palette__color");
    input.type = "color";
    input.value = (own[item.id] || item.hex).toLowerCase();
    input.dataset.themeKey = item.id;
    wrap.append(input, el("span", null, t(`pal.${item.id}`)));
    grid.append(wrap);
  }
  block.append(grid);
  if (extracted.length) {
    block.append(el("span", "ed-label", t("pal.picked")));
    const row = el("div", "ed-swatches");
    for (const hex of extracted) {
      const swatch = el("button", "ed-swatch");
      swatch.type = "button";
      swatch.dataset.themePick = hex;
      swatch.title = hex;
      swatch.setAttribute("aria-label", hex);
      swatch.setAttribute("aria-pressed", String(hex === paletteSource.accent || hex === paletteSource.secondary));
      swatch.style.background = hex;
      row.append(swatch);
    }
    block.append(row, el("p", "ed-hint ed-hint--small", t("pal.pickHint")));
  }
  const buttons = el("div", "ed-words__row");
  const fromImage = el("button", "ed-btn ed-btn--text", t("pal.fromImage"));
  fromImage.type = "button";
  fromImage.dataset.themeImage = "";
  const reset = el("button", "ed-btn ed-btn--text", t("pal.reset"));
  reset.type = "button";
  reset.dataset.themeReset = "";
  reset.disabled = !docNow().theme;
  buttons.append(fromImage, reset);
  block.append(buttons, el("p", "ed-hint", t("pal.hint")));
  return block;
}
function setTheme(next) {
  const spec = clone(pageNow());
  const own = cleanTheme(next);
  if (own) spec.theme = own;
  else delete spec.theme;
  commit(spec);
}
function themeFromPicks(mode) {
  const own = cleanTheme(docNow().theme) || {};
  const accent = paletteSource.accent || own.accent || "#B9F21D";
  const secondary = paletteSource.secondary || (extracted.length ? null : own.accentSecondary || null);
  return harmonize(extracted.length ? extracted : [accent], { mode, accent, secondary });
}
function applyExtracted(colours) {
  if (!colours.length) return toast(t("toast.image"));
  extracted = colours;
  paletteSource = { accent: null, secondary: null };
  setTheme(harmonize(colours, { mode: (cleanTheme(docNow().theme) || {}).mode || "dark" }));
  toast(t("toast.paletteApplied"));
}

// ── Typefaces added from a file ───────────────────────────────────────────
// A .ttf, .otf, .woff or .woff2 the user adds. It is kept in this browser
// (IndexedDB), never uploaded; text nodes refer to it as "file:Family name" and
// exports embed it. Where the file is not loaded, the text uses the body face.
const ADD_FONT = "__add-font__";
const REMOVE_FONT = "__remove-font__";
const fileFonts = new Map(); // family → { bytes, format, face }
// Version 2 adds the "music" store (songs added from a file) beside "fonts".
const fontDb = () => new Promise((resolve, reject) => {
  const request = window.indexedDB.open("greensystems-editor", 2);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains("fonts")) db.createObjectStore("fonts", { keyPath: "family" });
    if (!db.objectStoreNames.contains("music")) db.createObjectStore("music", { keyPath: "name" });
  };
  request.onsuccess = () => {
    // Another tab opening a newer version must not wait for this one.
    request.result.onversionchange = () => request.result.close();
    resolve(request.result);
  };
  request.onerror = () => reject(request.error);
});
async function fontStore(mode, run, name = "fonts") {
  const db = await fontDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const request = run(tx.objectStore(name));
    tx.oncomplete = () => { db.close(); resolve(request && request.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
/** Family name from the name table of a TrueType or OpenType file; null for other formats. */
function fontFileFamily(buffer) {
  const view = new DataView(buffer);
  const tag = (at) => String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));
  const sfnt = view.getUint32(0);
  if (!(sfnt === 0x00010000 || tag(0) === "OTTO" || tag(0) === "true")) return null;
  for (let index = 0; index < view.getUint16(4); index += 1) {
    const at = 12 + index * 16;
    if (tag(at) !== "name") continue;
    const base = view.getUint32(at + 8);
    const strings = base + view.getUint16(base + 4);
    const names = {};
    for (let record = 0; record < view.getUint16(base + 2); record += 1) {
      const r = base + 6 + record * 12;
      const platform = view.getUint16(r);
      const id = view.getUint16(r + 6);
      const length = view.getUint16(r + 8);
      const offset = strings + view.getUint16(r + 10);
      if ((id !== 1 && id !== 16) || names[id] || offset + length > buffer.byteLength) continue;
      let text = "";
      if (platform === 1) for (let k = 0; k < length; k += 1) text += String.fromCharCode(view.getUint8(offset + k));
      else for (let k = 0; k + 1 < length; k += 2) text += String.fromCharCode(view.getUint16(offset + k));
      if (text.trim()) names[id] = text.trim();
    }
    return names[16] || names[1] || null;
  }
  return null;
}
/** A family name that fits "file:…": letters, digits, spaces, dots, dashes and underscores. */
const safeFamily = (name) => String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ._-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 64);
const fontFormat = (name) => (/\.woff2$/i.test(name) ? "woff2" : /\.woff$/i.test(name) ? "woff" : /\.otf$/i.test(name) ? "opentype" : "truetype");
async function registerFileFont(record) {
  const face = new FontFace(record.family, record.bytes);
  await face.load();
  const old = fileFonts.get(record.family);
  if (old && old.face) document.fonts.delete(old.face);
  document.fonts.add(face);
  fileFonts.set(record.family, { bytes: record.bytes, format: record.format, face });
}
async function loadFileFonts() {
  try {
    const records = (await fontStore("readonly", (store) => store.getAll())) || [];
    for (const record of records) {
      try { await registerFileFont(record); } catch (error) { /* a damaged file is skipped */ }
    }
    if (records.length) renderAll();
  } catch (error) { /* no IndexedDB (private mode): added typefaces last until the page closes */ }
}
const fontInput = el("input");
fontInput.type = "file";
fontInput.accept = ".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2";
fontInput.hidden = true;
document.body.append(fontInput);
let fontTarget = null;
function pickFont(id) {
  fontTarget = id;
  fontInput.value = "";
  fontInput.click();
}
fontInput.addEventListener("change", async () => {
  const file = fontInput.files && fontInput.files[0];
  if (!file) return;
  try {
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name) || file.size > 20 * 1024 * 1024) throw new Error("type");
    const bytes = await file.arrayBuffer();
    const family = safeFamily(fontFileFamily(bytes) || file.name.replace(/\.[^.]+$/, "")) || "Typeface";
    const record = { family, name: file.name, format: fontFormat(file.name), bytes };
    await registerFileFont(record);
    try { await fontStore("readwrite", (store) => store.put(record)); } catch (error) { /* kept for this visit only */ }
    const node = fontTarget && nodeById(fontTarget);
    if (node && node.type === "text") commit(M.updateNode(pageNow(), node.id, { font: `file:${family}` }));
    else renderAll();
    toast(t("toast.fontAdded", { name: family }));
  } catch (error) {
    toast(t("toast.fontBad"));
  }
});
async function removeFileFont(family) {
  if (!family) return;
  const entry = fileFonts.get(family);
  if (entry && entry.face) document.fonts.delete(entry.face);
  fileFonts.delete(family);
  try { await fontStore("readwrite", (store) => store.delete(family)); } catch (error) { /* nothing stored */ }
  renderAll();
  toast(t("toast.fontRemoved", { name: family }));
}
/** The typeface menu: the five roles, the typefaces added in this browser, and add or remove. */
function fontOptions(node) {
  const list = options(textFontNames, (value) => t(`font.${value}`));
  for (const family of [...fileFonts.keys()].sort((a, b) => a.localeCompare(b))) list.push([`file:${family}`, t("font.file", { name: family })]);
  const current = fileFontFamily(node.font);
  if (current && !fileFonts.has(current)) list.push([node.font, t("font.missing", { name: current })]);
  list.push([ADD_FONT, t("font.add")]);
  if (current && fileFonts.has(current)) list.push([REMOVE_FONT, t("font.remove", { name: current })]);
  return list;
}
const base64Of = (bytes) => {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return window.btoa(binary);
};

// ── Music added from a file ───────────────────────────────────────────────
// An .mp3, .m4a, .wav, .ogg, .opus, .flac or .webm the user adds as background
// music. Like an added typeface it is kept in this browser (IndexedDB) and
// never uploaded; the document names it "file:Name". Play, the video, Reels,
// Story, the HTML export and the preview carry its sound. The user is
// reminded to use only music they have the rights to.
const ADD_MUSIC = "__add-music__";
const REMOVE_MUSIC = "__remove-music__";
const MUSIC_MAX_BYTES = 40 * 1024 * 1024;
const MUSIC_TYPES = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", oga: "audio/ogg", opus: "audio/ogg", flac: "audio/flac", webm: "audio/webm" };
const fileTunes = new Map(); // name → { bytes, type, buffer }
let tuneContext = null;
/** The page's own audio context for songs from a file (made on first use, after a click). */
function liveContext() {
  if (!tuneContext) tuneContext = new (window.AudioContext || window.webkitAudioContext)();
  if (tuneContext.state === "suspended") tuneContext.resume();
  return tuneContext;
}
/** Decoded once; an AudioBuffer plays in any context, live or offline. */
const decodeTune = (bytes) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(bytes.slice(0));
/** A song from a file, looped to `length` seconds with a fade in and a fade out; { stop }. */
function playFileTune(name, { volume = DEFAULT_MUSIC_VOLUME, length = Infinity, context, destination, at } = {}) {
  const entry = fileTunes.get(name);
  const level = Math.min(1, volume * FILE_MUSIC_GAIN);
  if (!entry || !entry.buffer || level <= 0) return { stop() {} };
  const audio = context || liveContext();
  const start = at ?? audio.currentTime + 0.03;
  const source = audio.createBufferSource();
  source.buffer = entry.buffer;
  source.loop = true;
  const gain = audio.createGain();
  const fadeIn = 0.6;
  const fadeOut = Number.isFinite(length) ? Math.min(1.5, length / 4) : 0;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(level, start + fadeIn);
  source.connect(gain).connect(destination || audio.destination);
  source.start(start);
  if (Number.isFinite(length)) {
    gain.gain.setValueAtTime(level, Math.max(start + fadeIn, start + length - fadeOut));
    gain.gain.linearRampToValueAtTime(0.0001, start + length);
    source.stop(start + length + 0.05);
  }
  return {
    stop() {
      try {
        const now = audio.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.08);
        source.stop(now + 0.5);
      } catch (error) { /* already stopped */ }
    },
  };
}
async function registerFileTune(record) {
  const buffer = await decodeTune(record.bytes);
  fileTunes.set(record.name, { bytes: record.bytes, type: record.type, buffer });
}
async function loadFileTunes() {
  try {
    const records = (await fontStore("readonly", (store) => store.getAll(), "music")) || [];
    for (const record of records) {
      try { await registerFileTune(record); } catch (error) { /* a damaged file is skipped */ }
    }
    if (records.length) renderAll();
  } catch (error) { /* no IndexedDB (private mode): added songs last until the page closes */ }
}
const musicInput = el("input");
musicInput.type = "file";
musicInput.accept = ".mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.webm,audio/*";
musicInput.hidden = true;
document.body.append(musicInput);
function pickMusic() {
  musicInput.value = "";
  musicInput.click();
}
/** The document's music set to `track`, keeping its volume. */
function setMusic(track) {
  const next = clone(docNow());
  const current = musicSettings(next);
  const volume = current ? current.volume : DEFAULT_MUSIC_VOLUME;
  if (!track) delete next.music;
  else next.music = Math.abs(volume - DEFAULT_MUSIC_VOLUME) > 0.001 ? { track, volume } : track;
  commitDoc(next);
}
musicInput.addEventListener("change", async () => {
  const file = musicInput.files && musicInput.files[0];
  if (!file) return;
  const extension = (/\.([a-z0-9]+)$/i.exec(file.name) || [])[1];
  const type = /^audio\//.test(file.type) ? file.type : MUSIC_TYPES[(extension || "").toLowerCase()];
  try {
    if (!type || file.size > MUSIC_MAX_BYTES) throw new Error("type");
    const bytes = await file.arrayBuffer();
    const name = safeFamily(file.name.replace(/\.[^.]+$/, "")) || "Music";
    const record = { name, file: file.name, type, bytes };
    await registerFileTune(record);
    try { await fontStore("readwrite", (store) => store.put(record), "music"); } catch (error) { /* kept for this visit only */ }
    stopTune();
    setMusic(`file:${name}`);
    toast(t("toast.musicAdded", { name }));
    window.setTimeout(listenMusic, 0);
  } catch (error) {
    toast(t("toast.musicBad"));
  }
});
async function removeFileTune(name) {
  if (!name) return;
  stopTune();
  fileTunes.delete(name);
  try { await fontStore("readwrite", (store) => store.delete(name), "music"); } catch (error) { /* nothing stored */ }
  const current = musicSettings(docNow());
  if (current && current.track === `file:${name}`) setMusic("");
  else renderAll();
  toast(t("toast.musicRemoved", { name }));
}
/** The music menu: none, the built-in tracks, the songs added in this browser, and add or remove. */
function musicChoices(spec) {
  const list = [["", t("music.none")], ...musicIds.map((id) => [id, t(`music.${id}`)])];
  for (const name of [...fileTunes.keys()].sort((a, b) => a.localeCompare(b))) list.push([`file:${name}`, t("music.file", { name })]);
  const current = musicSettings(spec);
  const name = current && fileTrackName(current.track);
  if (name && !fileTunes.has(name)) list.push([current.track, t("music.missing", { name })]);
  list.push([ADD_MUSIC, t("music.add")]);
  if (name && fileTunes.has(name)) list.push([REMOVE_MUSIC, t("music.remove", { name })]);
  return list;
}
/** The data URI of the document's own song, for the HTML export and the preview; "" without one. */
function musicSourceOf(spec) {
  const tune = musicOptions(spec);
  const entry = tune && fileTunes.get(fileTrackName(tune.track));
  return entry ? `data:${entry.type};base64,${base64Of(new Uint8Array(entry.bytes))}` : "";
}

// ── Images: upload, drop, paste ───────────────────────────────────────────
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"];
const imageInput = el("input");
imageInput.type = "file";
imageInput.accept = IMAGE_TYPES.join(",");
imageInput.hidden = true;
document.body.append(imageInput);
let imageTarget = "add";
function pickImage(target) {
  imageTarget = target;
  imageInput.click();
}
const readDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = reject;
  reader.readAsDataURL(file);
});
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (/^https:/i.test(src)) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}
/** A file as an embeddable image, scaled down to 1600 px on its long side. */
async function readImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("type");
  if (file.size > 12 * 1024 * 1024) throw new Error("big");
  const original = await readDataUrl(file);
  const image = await loadImage(original);
  const width = image.naturalWidth || 320;
  const height = image.naturalHeight || 240;
  const MAX = 1600;
  if (file.type === "image/svg+xml" || (Math.max(width, height) <= MAX && file.size < 900 * 1024)) return { src: original, width, height, image };
  const k = Math.min(1, MAX / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * k));
  canvas.height = Math.max(1, Math.round(height * k));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  const type = file.type === "image/jpeg" ? "image/jpeg" : file.type === "image/webp" ? "image/webp" : "image/png";
  const scaled = canvas.toDataURL(type, 0.88);
  return { src: scaled.length < original.length ? scaled : original, width, height, image };
}
/** The main colours of a loaded image. */
function coloursOf(image) {
  const width = image.naturalWidth || 160;
  const height = image.naturalHeight || 160;
  const k = Math.min(1, 160 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * k));
  canvas.height = Math.max(1, Math.round(height * k));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return extractPalette(context.getImageData(0, 0, canvas.width, canvas.height).data, { count: 8 }).map((colour) => colour.hex);
}
async function useImage(file, target = "add", at = null) {
  try {
    const picture = await readImage(file);
    if (target === "palette") return applyExtracted(coloursOf(picture.image));
    const selected = nodeById([...ui.selection][0]);
    if (target === "replace" && selected && selected.type === "image") return commit(M.updateNode(pageNow(), selected.id, { src: picture.src }));
    const k = Math.min(1, 320 / picture.width, 240 / picture.height);
    const patch = { src: picture.src, width: Math.max(48, Math.round(picture.width * k)), height: Math.max(48, Math.round(picture.height * k)) };
    const label = file.name.replace(/\.[a-z0-9]+$/i, "").trim() || labelOf("image") || "Image";
    if (!at) return addAtCentre("image", { label, patch });
    const result = M.addNode(pageNow(), "image", at, { grid: grid(), label, patch });
    selectOnly([result.id]);
    commit(result.spec);
  } catch (error) {
    toast(t(error && error.message === "big" ? "toast.imageBig" : "toast.image"));
  }
}
imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  imageInput.value = "";
  if (file) useImage(file, imageTarget);
});

function renderInspector() {
  const model = inspectorModel();
  // A select whose options change (the typeface or music menu after adding a file) rebuilds the panel.
  const signature = `${getLang()}:${model.scope}:${model.id}:${model.fields.map((field) => `${field[1] || "-"}${field[3] && field[3].options && (field[1] === "font" || field[1] === "music") ? `#${field[3].options.map((option) => option[0]).join("|")}` : ""}`).join(",")}`;
  if (inspector.dataset.signature === signature) {
    // Same subject: refresh the values without rebuilding, so focus survives.
    for (const [, key, value, opts = {}] of model.fields) {
      const input = key && key !== "words" && $(`[data-key="${key}"]`, inspector);
      if (!input || input === document.activeElement) continue;
      if (opts.type === "checkbox") input.checked = Boolean(value);
      else input.value = String(value ?? "");
    }
    const block = $(".ed-words", inspector);
    if (block && model.scope === "node") block.replaceWith(wordsBlock(nodeById(model.id)));
    const colours = $(".ed-palette", inspector);
    if (colours) colours.replaceWith(paletteBlock());
    const style = $(".ed-tstyle", inspector);
    if (style && model.scope === "node") style.replaceWith(textStyleBlock(nodeById(model.id)));
    const lines = $(".ed-term", inspector);
    if (lines && model.scope === "node") lines.replaceWith(terminalBlock(nodeById(model.id)));
    const sockets = $(".ed-ports", inspector);
    if (sockets && model.scope === "node") sockets.replaceWith(portsBlock(nodeById(model.id)));
    return;
  }
  inspector.dataset.signature = signature;
  inspector.dataset.scope = model.scope;
  inspector.replaceChildren(el("span", "ed-eyebrow", t("insp.properties")), el("h2", "ed-heading", model.heading));
  if (model.hint) inspector.append(el("p", "ed-hint", model.hint));
  let row = null;
  for (const [label, key, value, opts = {}] of model.fields) {
    if (label === "rule") {
      row = null;
      inspector.append(el("hr", "ed-rule"));
      continue;
    }
    if (label === "custom") {
      row = null;
      inspector.append(
        key === "palette" ? paletteBlock()
          : key === "terminal" ? terminalBlock(nodeById(model.id))
            : key === "textStyle" ? textStyleBlock(nodeById(model.id))
              : key === "ports" ? portsBlock(nodeById(model.id))
                : wordsBlock(nodeById(model.id)),
      );
      continue;
    }
    const field = control(label, key, value, opts);
    if (opts.half) {
      if (!row || row.children.length === 2) {
        row = el("div", "ed-row");
        inspector.append(row);
      }
      row.append(field);
    } else {
      row = null;
      inspector.append(field);
    }
  }
  if (model.actions.length) {
    inspector.append(el("hr", "ed-rule"));
    const actionsEl = el("div", "ed-actions");
    for (const [action, iconName, label] of model.actions) {
      const button = el("button", "ed-btn ed-btn--text ed-btn--wide");
      button.type = "button";
      button.dataset.act = action;
      button.innerHTML = icon(iconName, 14);
      button.append(el("span", null, label));
      actionsEl.append(button);
    }
    inspector.append(actionsEl);
  }
}

function changeTextMotion(node, key, value) {
  const motion = typeof node.textMotion === "string" ? { by: node.textMotion } : { ...(node.textMotion || {}) };
  if (key === "motion-by") {
    if (!value) return undefined;
    motion.by = value;
    if (value === "letter" && !motion.effect) motion.effect = "type";
    if (value !== "letter" && motion.effect === "type") delete motion.effect;
    delete motion.step;
  } else if (key === "motion-effect") {
    motion.effect = value;
  } else if (key === "motion-step") {
    motion.step = Math.max(0.01, value);
  } else if (key === "motion-duration") {
    if (value > 0) motion.duration = Math.max(0.01, value);
    else delete motion.duration;
  } else if (key === "motion-delay") {
    if (value > 0) motion.delay = value;
    else delete motion.delay;
  }
  return motion.by ? motion : undefined;
}

inspector.addEventListener("change", (event) => {
  const input = event.target;
  if (input.dataset.themeKey) {
    const own = cleanTheme(docNow().theme) || {};
    return setTheme({ ...own, [input.dataset.themeKey]: input.value.toUpperCase() });
  }
  if (input.dataset.wordsWeight !== undefined) return markWords({ weight: input.value ? Number(input.value) : null });
  const key = input.dataset.key;
  if (!key) return;
  const spec = pageNow();
  const scope = inspector.dataset.scope;
  let value = input.type === "checkbox" ? input.checked : input.value;
  if (input.type === "number") value = number(value, 0);
  if (input.dataset.kind === "details") value = M.parseDetails(value);
  if (input.dataset.kind === "terminal") value = parseTerminal(value);
  if (input.dataset.kind === "values") value = M.parseValues(value);
  if (input.dataset.kind === "list") value = M.parseList(value);
  if (input.dataset.kind === "people") value = M.parsePeople(value);
  if (typeof value === "string" && input.tagName !== "TEXTAREA") value = value.trim();
  if (typeof value === "string" && input.tagName === "TEXTAREA") value = value.replace(/^\s+|\s+$/g, "");

  if (scope === "node") {
    const id = [...ui.selection][0];
    const node = nodeById(id);
    if (key === "icon" && value && !iconNames.includes(value)) return toast(t("toast.unknownIcon", { name: value }));
    if (key === "href" && value && !/^(https?:|mailto:|#)/i.test(value)) return toast(t("toast.link"));
    if (key === "id") {
      if (!value || (spec.nodes || []).some((item) => item.id === value && item.id !== id)) return toast(t("toast.id"));
      ui.selection = new Set([value]);
    }
    if (key === "font" && value === ADD_FONT) {
      input.value = node.font || "body";
      return pickFont(id);
    }
    if (key === "font" && value === REMOVE_FONT) return removeFileFont(fileFontFamily(node.font));
    if (key === "type") return commit(M.retype(spec, id, value));
    if (key.startsWith("motion-")) return commit(M.updateNode(spec, id, { textMotion: changeTextMotion(node, key, value) }));
    if (input.dataset.kind === "grid") {
      const grid = M.parseGrid(value);
      return commit(M.updateNode(spec, id, { columns: grid.columns, data: grid.data }));
    }
    if (key === "animate") value = value ? "reveal" : undefined;
    if (key === "weight") value = Number(value) === 500 ? undefined : Number(value);
    if (key === "highlight") value = value >= 1 ? Math.round(value) - 1 : undefined;
    if (key === "delay" && !value) value = undefined;
    if (key === "duration") value = value > 0 ? clamp(value, 0.1, 30) : undefined;
    if (key === "textScale") value = value && Math.round(value) !== 100 ? clamp(value / 100, 0.5, 4) : undefined;
    if (key === "color" && value === "text") value = undefined;
    if (key === "tracking" && !value) value = undefined;
    if (["accent", "typing", "uppercase", "caption", "legend", "border", "grow"].includes(key) && !value) value = undefined;
    if (key === "sound") value = value ? undefined : false;
    if (key === "fit" && value === "contain") value = undefined;
    return commit(M.updateNode(spec, id, { [key]: value }));
  }
  if (scope === "edge") {
    if (key === "arrow" || key === "arrowAt") {
      const shape = $('[data-key="arrow"]', inspector).value;
      const at = $('[data-key="arrowAt"]', inspector).value;
      const next = M.updateEdge(spec, ui.edge, { arrow: undefined });
      const arrow = arrowValue(shape, at);
      if (arrow !== undefined) next.edges[ui.edge].arrow = arrow;
      return commit(next);
    }
    if (key === "fromPort" || key === "toPort") value = value === "auto" ? undefined : value;
    if ((key === "dashed" || key === "accent") && !value) value = undefined;
    if (key === "sound") value = value ? undefined : false;
    if (key === "delay" && !value) value = undefined;
    if (key === "duration") value = value > 0 ? Math.max(0.1, value) : undefined;
    if (key === "textScale") value = value && Math.round(value) !== 100 ? clamp(value / 100, 0.5, 4) : undefined;
    if (key === "neon") value = NEON_COLORS.includes(value) ? value : undefined;
    if (key === "thickness") value = value > 0 ? clamp(Math.round(value * 10) / 10, 0.5, 12) : undefined;
    return commit(M.updateEdge(spec, ui.edge, { [key]: value }));
  }
  if (scope === "diagram" && key === "sheetName") {
    return commitDoc(M.renamePage(docNow(), ui.page, value));
  }
  if (scope === "diagram") {
    const next = clone(spec);
    if (["progressive", "loop", "autoplay", "presentationAnimate"].includes(key)) {
      const presentation = { ...(next.presentation || {}) };
      if (key === "presentationAnimate") {
        if (value) delete presentation.animate;
        else presentation.animate = false;
      } else if (key === "autoplay") {
        if (value >= 2) presentation.autoplay = value;
        else delete presentation.autoplay;
      } else if (value) presentation[key] = true;
      else delete presentation[key];
      if (Object.keys(presentation).length) next.presentation = presentation;
      else delete next.presentation;
    } else if (key === "page") {
      return applySheetFormat(value);
    } else if (key === "motion") {
      if (value) next.motion = "build";
      else delete next.motion;
    } else if (key === "videoDuration") {
      if (value >= 1) next.videoDuration = Math.min(120, Math.round(value));
      else delete next.videoDuration;
    } else if (key === "background" || key === "backgroundSize") {
      // A pattern with its own spacing keeps it; the default spacing stays implicit.
      const pattern = key === "background" ? value : backgroundOf(next.background).pattern;
      const custom = key === "backgroundSize" ? value : typeof next.background === "object" && next.background ? next.background.size : undefined;
      const sized = backgroundOf({ pattern, size: custom });
      const plain = backgroundOf(pattern);
      if (pattern === "solid") delete next.background;
      else if (custom !== undefined && sized.size !== plain.size) next.background = { pattern, size: sized.size };
      else next.background = pattern;
    } else if (key === "music" && value === ADD_MUSIC) {
      const current = musicSettings(spec);
      input.value = current ? current.track : "";
      return pickMusic();
    } else if (key === "music" && value === REMOVE_MUSIC) {
      const current = musicSettings(spec);
      return removeFileTune(current && fileTrackName(current.track));
    } else if (key === "music" || key === "musicVolume") {
      const current = musicSettings(next);
      const track = key === "music" ? value : current ? current.track : "";
      const volume = key === "musicVolume" ? clamp(value, 0, 100) / 100 : current ? current.volume : DEFAULT_MUSIC_VOLUME;
      if (!track) delete next.music;
      else next.music = Math.abs(volume - DEFAULT_MUSIC_VOLUME) > 0.001 ? { track, volume } : track;
      // Choosing a track plays a sample of it; choosing none stops it.
      stopTune();
      if (key === "music" && track) window.setTimeout(listenMusic, 0);
    } else if (key === "sound" || key === "soundVolume" || key === "soundStyle" || key === "soundTyping") {
      const on = key === "sound" ? value : Boolean(soundOptions(next));
      const volume = key === "soundVolume" ? clamp(value, 0, 100) / 100 : soundVolumeOf(next);
      const style = key === "soundStyle" ? value : soundSettings(next).style;
      // Typing follows the style; it is saved only when it differs from the style's own.
      const typing = key === "soundTyping" ? value : key === "soundStyle" ? styleTypes(style) : soundSettings(next).typing;
      const settings = {
        ...(Math.abs(volume - DEFAULT_VOLUME) > 0.001 ? { volume } : {}),
        ...(style !== DEFAULT_STYLE ? { style } : {}),
        ...(typing !== styleTypes(style) ? { typing } : {}),
      };
      const custom = Object.keys(settings).length > 0;
      // Choosing a style turns the sounds on: you hear it right away.
      if (on || key === "soundStyle") next.sound = custom ? settings : true;
      else if (custom) next.sound = { enabled: false, ...settings };
      else delete next.sound;
      if (key === "soundStyle") window.setTimeout(listen, 0);
    } else if (key === "width" || key === "height") {
      next[key] = Math.max(200, value);
    } else if (key === "title") {
      next.title = value || t("doc.untitled");
    } else if (value === "" || (key === "lang" && value === "en")) {
      delete next[key];
    } else {
      next[key] = value;
    }
    commit(next);
    if (["width", "height", "page"].includes(key)) fit();
  }
});

function markWords(style) {
  const id = [...ui.selection][0];
  if (!id || !ui.words.picked.size) return toast(t("words.pick"));
  commit(M.markText(pageNow(), id, { unit: ui.words.unit, indexes: [...ui.words.picked], style }));
}
inspector.addEventListener("click", (event) => {
  const styleButton = event.target.closest("[data-text-style]");
  if (!styleButton) return;
  const id = [...ui.selection][0];
  if (id) commit(M.applyTextStyle(pageNow(), id, styleButton.dataset.textStyle));
});
inspector.addEventListener("click", (event) => {
  const button = event.target.closest("[data-port],[data-ports]");
  if (!button) return;
  const id = [...ui.selection][0];
  const node = id && nodeById(id);
  const layout = node && illustrationPorts(node.art);
  if (!layout) return;
  const before = new Set(Array.isArray(node.ports) ? node.ports : []);
  let picked = new Set(before);
  if (button.dataset.port) {
    const number = Number(button.dataset.port);
    if (picked.has(number)) picked.delete(number);
    else picked.add(number);
  } else {
    picked = new Set(button.dataset.ports === "all" ? Array.from({ length: layout.count }, (_, index) => index + 1) : []);
  }
  const patch = { ports: [...picked].sort((a, b) => a - b) };
  // The first port picked also starts the blinking.
  if (!before.size && picked.size) patch.live = true;
  commit(M.updateNode(pageNow(), id, patch));
});
inspector.addEventListener("click", (event) => {
  const toneButton = event.target.closest("[data-term-tone]");
  if (!toneButton) return;
  const id = [...ui.selection][0];
  if (id) commit(M.setLineTone(pageNow(), id, Number(toneButton.dataset.termLine), toneButton.dataset.termTone));
});
inspector.addEventListener("click", (event) => {
  const pick = event.target.closest("[data-theme-mode],[data-theme-pick],[data-theme-image],[data-theme-reset],[data-theme-preset]");
  if (!pick) return;
  if (pick.dataset.themeImage !== undefined) return pickImage("palette");
  if (pick.dataset.themeReset !== undefined) {
    extracted = [];
    paletteSource = { accent: null, secondary: null };
    setTheme(null);
    return toast(t("toast.paletteReset"));
  }
  const mode = pick.dataset.themeMode || (cleanTheme(docNow().theme) || {}).mode || "dark";
  const chosen = pick.dataset.themePreset ? themePresets.find((preset) => preset.id === pick.dataset.themePreset) : null;
  const current = presetOf(docNow().theme);
  if (chosen || (pick.dataset.themeMode && current)) {
    extracted = [];
    paletteSource = { accent: null, secondary: null };
    return setTheme((chosen || current.preset)[mode]);
  }
  if (pick.dataset.themePick) {
    const hex = pick.dataset.themePick;
    if (event.shiftKey) paletteSource.secondary = hex === paletteSource.accent ? null : hex;
    else paletteSource = { accent: hex, secondary: paletteSource.secondary === hex ? null : paletteSource.secondary };
  }
  setTheme(themeFromPicks(mode));
});
inspector.addEventListener("click", (event) => {
  const target = event.target.closest("[data-chip],[data-swatch],[data-words-unit],[data-words-clear],[data-words-all]");
  if (!target) return;
  if (target.dataset.wordsUnit) {
    ui.words.unit = target.dataset.wordsUnit;
    ui.words.picked = new Set();
    return renderInspector();
  }
  if (target.dataset.chip !== undefined) {
    const index = Number(target.dataset.chip);
    if (ui.words.picked.has(index)) ui.words.picked.delete(index);
    else ui.words.picked.add(index);
    target.setAttribute("aria-pressed", String(ui.words.picked.has(index)));
    return;
  }
  if (target.dataset.wordsAll !== undefined) {
    const chips = $$("[data-chip]", inspector);
    const every = chips.length && chips.every((chip) => ui.words.picked.has(Number(chip.dataset.chip)));
    ui.words.picked = new Set(every ? [] : chips.map((chip) => Number(chip.dataset.chip)));
    for (const chip of chips) chip.setAttribute("aria-pressed", String(ui.words.picked.has(Number(chip.dataset.chip))));
    return;
  }
  if (target.dataset.swatch) return markWords({ color: target.dataset.swatch });
  if (target.dataset.wordsClear !== undefined) return markWords({ color: null, weight: null });
});

// ── Library: shapes, connectors, icons and slides ─────────────────────────
const artName = (name) => nameOf(`art-${name}`, (illustrationRegistry[name] || {}).label);
const itemName = (item) => (item.startsWith("preset:") ? nameOf(item.slice(7)) : item.startsWith("art:") ? artName(item.slice(4)) : nameOf(item));
function thumbnail(item) {
  const key = item.startsWith("preset:") ? item.slice(7) : null;
  const entry = key ? M.presets[key] : item.startsWith("art:") ? { type: "illustration", patch: M.illustrationPatch(item.slice(4)) } : null;
  const type = entry ? entry.type : item;
  const node = M.createNode({ nodes: [] }, type, { x: 0, y: 0 }, { grid: 1, patch: entry ? entry.patch : null });
  delete node.textMotion;
  if (type === "image") node.label = itemName(item);
  if (type === "text") {
    node.label = itemName(item);
    node.width = Math.max(60, node.label.length * number(node.size, 18) * 0.6);
    node.height = number(node.size, 18) * 1.3;
  }
  node.x = 6;
  node.y = 6;
  return renderDiagram({ title: type, width: node.width + 12, height: node.height + 12, nodes: [node] }).replace(/<rect width="100%" height="100%"[^>]*\/>/, "");
}
function connectorThumb(style) {
  return svgDocument(connector([[6, 14], [86, 14]], {
    arrow: style.arrow ?? true,
    dash: style.dashed ? "5 5" : null,
    color: style.accent ? theme.accent : theme.lineStrong,
    width: style.accent ? 2 : 1.6,
  }), { width: 92, height: 28, title: "connector" }).replace(/<rect width="100%" height="100%"[^>]*\/>/, "");
}
function art(markup, className = "ed-shape__art") {
  const wrap = el("span", className);
  wrap.innerHTML = markup;
  const svg = wrap.firstElementChild;
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("aria-hidden", "true");
  return wrap;
}
function renderShapes() {
  const pane = $('[data-pane="shapes"]');
  const query = ($("[data-library-search]", pane) || {}).value || "";
  pane.replaceChildren();
  const search = el("input", "ed-input ed-search");
  search.type = "search";
  search.placeholder = t("library.search");
  search.setAttribute("aria-label", t("library.search"));
  search.dataset.librarySearch = "";
  search.value = query;
  pane.append(search);
  for (const [group, items] of PALETTE) {
    const section = el("section", "ed-group");
    section.dataset.group = group;
    section.append(el("span", "ed-label", t(`group.${group}`)));
    if (!items) {
      const list = el("div", "ed-shapes");
      for (const [key, style] of CONNECTORS) {
        const button = el("button", "ed-shape ed-shape--line");
        button.type = "button";
        button.dataset.connector = key;
        button.dataset.name = `${key} ${nameOf(key)}`.toLowerCase();
        button.title = nameOf(key);
        button.setAttribute("aria-pressed", String(ui.connector[0] === key));
        button.append(art(connectorThumb(style)), el("span", "ed-shape__name", nameOf(key)));
        list.append(button);
      }
      section.append(list, el("p", "ed-hint ed-hint--small", t("connectors.hint")));
      pane.append(section);
      continue;
    }
    const list = el("div", "ed-shapes");
    for (const item of items) {
      const button = el("button", "ed-shape");
      button.type = "button";
      button.dataset.add = item;
      const keywords = item.startsWith("art:") ? (illustrationRegistry[item.slice(4)] || { keywords: [] }).keywords.join(" ") : "";
      button.dataset.name = `${item} ${itemName(item)} ${keywords}`.toLowerCase();
      button.title = item === "image" ? t("library.upload") : t("library.add", { name: itemName(item) });
      button.append(art(thumbnail(item)), el("span", "ed-shape__name", itemName(item)));
      list.append(button);
    }
    section.append(list);
    pane.append(section);
  }
  pane.append(Object.assign(el("p", "ed-hint", t("library.none")), { hidden: true, className: "ed-hint ed-empty" }));
  filterShapes(query);
}
function filterShapes(query) {
  const pane = $('[data-pane="shapes"]');
  const term = query.trim().toLowerCase();
  let shown = 0;
  for (const section of $$(".ed-group", pane)) {
    let any = false;
    for (const button of $$("[data-name]", section)) {
      const match = !term || button.dataset.name.includes(term);
      button.hidden = !match;
      any = any || match;
    }
    section.hidden = !any;
    if (any) shown += 1;
  }
  $(".ed-empty", pane).hidden = shown > 0;
}

function renderIcons() {
  const pane = $('[data-pane="icons"]');
  const query = ($("[data-icon-search]", pane) || {}).value || "";
  const category = ($("[data-icon-category]", pane) || {}).value || "all";
  pane.replaceChildren();
  const search = el("input", "ed-input ed-search");
  search.type = "search";
  search.placeholder = t("icons.search");
  search.setAttribute("aria-label", t("icons.search"));
  search.dataset.iconSearch = "";
  search.value = query;
  const select = el("select", "ed-input ed-search");
  select.dataset.iconCategory = "";
  select.setAttribute("aria-label", t("icons.all"));
  for (const [value, label] of [["all", t("icons.all")], ...iconCategories.map((item) => [item.id, nameOf(`cat-${item.id}`, item.label)])]) {
    const option = el("option", null, label);
    option.value = value;
    select.append(option);
  }
  select.value = category;
  const found = findIcons(query, category);
  const list = el("div", "ed-icons");
  for (const name of found) {
    const button = el("button", "ed-icon");
    button.type = "button";
    button.dataset.addIcon = name;
    button.title = name;
    button.setAttribute("aria-label", name);
    button.innerHTML = iconInline(name, { size: 22 });
    list.append(button);
  }
  pane.append(search, select, el("span", "ed-label", t("icons.count", { n: found.length })), list, el("p", "ed-hint ed-hint--small", t("icons.hint")));
}

function renderSlides() {
  const pane = $('[data-pane="slides"]');
  const slides = current().slides || [];
  const active = document.activeElement;
  if (active && pane.contains(active) && active.matches("input,textarea") && pane.dataset.count === String(slides.length)) return;
  pane.dataset.count = String(slides.length);
  pane.replaceChildren();
  const add = el("button", "ed-btn ed-btn--text ed-btn--wide");
  add.type = "button";
  add.dataset.act = "slide";
  add.innerHTML = icon("plus", 14);
  add.append(el("span", null, ui.selection.size ? t("slides.fromSelection") : t("slides.new")));
  pane.append(add);
  pane.append(el("p", "ed-hint", slides.length ? t("slides.hintSome") : t("slides.hintNone")));
  pane.firstElementChild.style.marginBottom = "12px";
  slides.forEach((slide, index) => {
    const card = el("div", "ed-slide");
    const open = ui.slide === index;
    card.classList.toggle("is-open", open);
    const head = el("button", "ed-slide__head");
    head.type = "button";
    head.dataset.slide = String(index);
    head.setAttribute("aria-expanded", String(open));
    head.append(el("span", "ed-slide__num", String(index + 1).padStart(2, "0")), el("span", "ed-slide__title", slide.title || t("slides.untitled")), el("span", "ed-slide__count", `${(slide.focus || []).length}`));
    card.append(head);
    if (open) {
      const body = el("div", "ed-slide__body");
      const title = control(t("slides.title"), "title", slide.title || "");
      const notes = control(t("slides.notes"), "notes", slide.notes || "", { type: "textarea" });
      const tools = el("div", "ed-mini");
      for (const [action, iconName, label] of [["slide-focus", "target", t("slides.focus")], ["slide-select", "eye", t("slides.select")], ["slide-up", "arrow-up", t("slides.up")], ["slide-down", "arrow-down", t("slides.down")], ["slide-delete", "trash", t("slides.delete")]]) {
        const button = el("button", "ed-btn");
        button.type = "button";
        button.dataset.act = action;
        button.title = label;
        button.setAttribute("aria-label", label);
        button.innerHTML = icon(iconName, 14);
        tools.append(button);
      }
      body.append(title, notes, tools);
      card.append(body);
    }
    pane.append(card);
  });
}
$('[data-pane="slides"]').addEventListener("change", (event) => {
  const key = event.target.dataset.key;
  if (key && ui.slide !== null) commit(M.updateSlide(pageNow(), ui.slide, { [key]: event.target.value }));
});
$('[data-pane="shapes"]').addEventListener("input", (event) => {
  if (event.target.dataset.librarySearch !== undefined) filterShapes(event.target.value);
});
$('[data-pane="icons"]').addEventListener("input", (event) => {
  if (event.target.dataset.iconSearch === undefined && event.target.dataset.iconCategory === undefined) return;
  const focused = event.target.dataset.iconSearch !== undefined;
  const caret = event.target.selectionStart;
  renderIcons();
  if (focused) {
    const search = $("[data-icon-search]");
    search.focus();
    if (caret !== null && caret !== undefined) search.setSelectionRange(caret, caret);
  }
});

// ── Status ────────────────────────────────────────────────────────────────
function renderStatus() {
  const spec = current();
  const result = validateSpec(docNow());
  const state = $(".ed-status__state");
  state.classList.toggle("is-invalid", !result.ok);
  $("[data-status]").textContent = result.ok ? t("status.valid") : t(result.errors.length === 1 ? "status.problem" : "status.problems", { n: result.errors.length });
  state.dataset.errors = JSON.stringify(result.errors);
  const nodes = (spec.nodes || []).length;
  const edges = (spec.edges || []).length;
  $("[data-selection]").textContent = ui.edge !== null ? t("status.edge") : ui.selection.size ? t("status.selected", { n: ui.selection.size }) : t("status.counts", { nodes, edges });
  $("[data-act=undo]").disabled = !history.canUndo();
  $("[data-act=redo]").disabled = !history.canRedo();
  $("[data-act=snap]").setAttribute("aria-pressed", String(ui.snap));
  const title = $("[data-field=title]");
  if (title !== document.activeElement) title.value = spec.title || "";
}

function renderAll() {
  renderCanvas();
  renderInspector();
  renderSlides();
  renderSheets();
  renderStatus();
  // The dock marks Properties while something is selected.
  const dot = $(".ed-dock__dot");
  if (dot) dot.hidden = !(ui.selection.size || ui.edge !== null);
}

// ── Export ────────────────────────────────────────────────────────────────
const fontCache = new Map();
async function fontCss(markup) {
  let css = "";
  for (const id of fontsFor(markup, current().fonts)) {
    const font = getFont(id);
    if (!font || !font.bundled) continue;
    if (!fontCache.has(id)) {
      try {
        const response = await fetch(`../${font.file}`);
        if (!response.ok) throw new Error(String(response.status));
        const bytes = new Uint8Array(await response.arrayBuffer());
        const mime = font.format === "woff2" ? "font/woff2" : "font/ttf";
        fontCache.set(id, fontFaceRule(id, `data:${mime};base64,${base64Of(bytes)}`));
      } catch (error) {
        fontCache.set(id, "");
      }
    }
    css += fontCache.get(id);
  }
  // Typefaces added from a file travel inside the export when the drawing uses them.
  for (const [family, entry] of fileFonts) {
    if (!markup.includes(`'${family}'`)) continue;
    const mime = { woff2: "font/woff2", woff: "font/woff", opentype: "font/otf" }[entry.format] || "font/ttf";
    css += `@font-face{font-family:'${family}';font-style:normal;font-display:swap;src:url(data:${mime};base64,${base64Of(new Uint8Array(entry.bytes))}) format("${entry.format}")}`;
  }
  return css;
}
function download(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = el("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function guard() {
  const result = validateSpec(docNow());
  if (!result.ok) toast(t("toast.fix", { n: result.errors.length }));
  return result.ok;
}
/** File name for a sheet: title, then the sheet number and name when there are several, then the format. */
const fileName = (spec, format, extension, index = ui.page) => {
  const sheet = M.isPaged(docNow()) ? `-${String(index + 1).padStart(2, "0")}-${slugify(sheetLabel(index))}` : "";
  return `${slugify(spec.title)}${sheet}${format ? `-${formatSlug(format)}` : ""}.${extension}`;
};

/** A still PNG of the diagram, optionally fitted to a format. Resolves to a Blob. */
/**
 * The sheet, still (every animation finished), drawn on a canvas at up to
 * `maxFactor` times its size and at most `maxPixels` pixels.
 */
async function stillCanvas(spec, format, { maxFactor = 3, maxPixels = 16e6 } = {}) {
  const still = M.staticSpec(spec);
  const width = number(still.width, 1100);
  const height = number(still.height, 680);
  const frameBox = format ? fitToFormat(width, height, format) : { width, height };
  let factor = maxFactor;
  while (factor > 1 && frameBox.width * factor * frameBox.height * factor > maxPixels) factor -= 1;
  const markup = renderDiagram(still, { fontFace: await fontCss(renderDiagram(still)), format })
    .replace(/(<svg[^>]*?) width="[^"]*" height="[^"]*"/, `$1 width="${frameBox.width * factor}" height="${frameBox.height * factor}"`);
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    const canvas = el("canvas");
    canvas.width = frameBox.width * factor;
    canvas.height = frameBox.height * factor;
    canvas.getContext("2d", { willReadFrequently: true }).drawImage(image, 0, 0);
    return { canvas, width: frameBox.width, height: frameBox.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function pngBlob(spec, format) {
  const { canvas } = await stillCanvas(spec, format);
  return new Promise((resolve) => canvas.toBlob(resolve));
}

// ── PDF: every sheet, one page each ──────────────────────────────────────
// Each page is the sheet drawn at twice its size (at most 12 million pixels),
// stored losslessly (deflated by the browser's CompressionStream), or as a
// high-quality JPEG where CompressionStream is missing. 96 px = 1 inch.
async function deflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function pdfBlob(doc, format, progress = () => {}) {
  const count = M.pageCount(doc);
  const pages = [];
  for (let index = 0; index < count; index += 1) {
    progress(index + 1, count);
    const spec = M.pageAt(doc, index);
    const { canvas, width, height } = await stillCanvas(spec, format, { maxFactor: 2, maxPixels: 12e6 });
    let image;
    if (window.CompressionStream) {
      const rgba = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data;
      image = { width: canvas.width, height: canvas.height, data: await deflate(rgbFromRgba(rgba, backgroundRgb(spec))), filter: "FlateDecode" };
    } else {
      const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
      image = { width: canvas.width, height: canvas.height, data: new Uint8Array(await jpeg.arrayBuffer()), filter: "DCTDecode" };
    }
    pages.push({ width: width * 0.75, height: height * 0.75, image });
    await wait(0);
  }
  return new Blob([createPdf(pages, { title: doc.title || "" })], { type: "application/pdf" });
}
/** The sheet's canvas colour as RGB, for pixels the drawing leaves see-through. */
function backgroundRgb(spec) {
  const hex = String((pageColors(spec.theme) || {}).canvas || "#101214").replace("#", "");
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6);
  const value = Number.parseInt(full, 16);
  return Number.isFinite(value) ? [(value >> 16) & 255, (value >> 8) & 255, value & 255] : [0, 0, 0];
}
// ── Video: the animations recorded frame by frame ─────────────────────────
// Each frame is the exported SVG with every animation paused at one moment
// (a negative delay), drawn to a canvas that the browser's own recorder films
// in real time, up to 30 frames per second: MP4 where the browser can, WebM
// otherwise. The tab must stay open while it records.
const VIDEO_FPS = 30;
const VIDEO_LEAD = 0.8;
const VIDEO_TYPES = [["video/mp4;codecs=avc1.640028", "mp4"], ["video/mp4;codecs=avc1", "mp4"], ["video/mp4", "mp4"], ["video/webm;codecs=vp9", "webm"], ["video/webm;codecs=vp8", "webm"], ["video/webm", "webm"]];
// With sound: the same containers with an audio codec named.
const VIDEO_AUDIO_TYPES = [["video/mp4;codecs=avc1.640028,mp4a.40.2", "mp4"], ["video/mp4;codecs=avc1,mp4a.40.2", "mp4"], ["video/mp4;codecs=avc1,opus", "mp4"], ["video/webm;codecs=vp9,opus", "webm"], ["video/webm;codecs=vp8,opus", "webm"]];
function videoType(withAudio = false) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
  return (withAudio ? VIDEO_AUDIO_TYPES : VIDEO_TYPES).find(([type]) => MediaRecorder.isTypeSupported(type)) || null;
}
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, Math.max(0, ms)));
function svgImage(markup) {
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  const image = new Image();
  return new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  }).finally(() => window.setTimeout(() => URL.revokeObjectURL(url), 0));
}
/**
 * Seconds of video and GIF for a sheet: the sheet's own `videoDuration` (1 to
 * 120 s) when it has one, otherwise its animations and a short hold, 3 to 60 s.
 */
const videoSeconds = (spec) => (number(spec.videoDuration, 0) >= 1
  ? Math.min(120, number(spec.videoDuration, 0))
  : Math.min(60, Math.max(3, motionLength(spec) + 1.2)));
/**
 * The sheet ready to be filmed: its exported SVG mounted out of sight with the
 * long side at `longSide` px (never more than twice the sheet; even sizes for
 * the encoders), and `drawAt(time)` paints it on `canvas` as it looks `time`
 * seconds into its animations. `dispose()` takes it away.
 */
async function animatedSheet(spec, format, longSide, { read = false, inset = null } = {}) {
  const width = number(spec.width, 1100);
  const height = number(spec.height, 680);
  const box = format ? fitToFormat(width, height, format, { inset }) : { width, height };
  const factor = Math.min(2, longSide / Math.max(box.width, box.height));
  const even = (value) => Math.max(2, Math.round((value * factor) / 2) * 2);
  const w = even(box.width);
  const h = even(box.height);
  const seconds = videoSeconds(spec);
  // Reduced motion is a reading preference; a video file always moves.
  const markup = renderDiagram(spec, { fontFace: await fontCss(renderDiagram(spec)), format, inset })
    .replace(/\(prefers-reduced-motion: reduce\)/g, "(max-width: 0px)")
    .replace(/(<svg[^>]*?) width="[^"]*" height="[^"]*"/, `$1 width="${w}" height="${h}"`);
  const holder = el("div");
  holder.setAttribute("aria-hidden", "true");
  holder.style.cssText = `position:fixed;left:${-w - 200}px;top:0;width:${w}px;height:${h}px;visibility:hidden;pointer-events:none;overflow:hidden`;
  holder.innerHTML = markup;
  document.body.append(holder);
  const root = holder.firstElementChild;
  const moving = [];
  for (const node of [root, ...root.querySelectorAll("*")]) {
    const style = window.getComputedStyle(node);
    if (!style.animationName || style.animationName === "none") continue;
    moving.push([node, style.animationDelay.split(",").map((part) => parseFloat(part) * (/ms\s*$/.test(part) ? 0.001 : 1) || 0)]);
  }
  const canvas = el("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d", read ? { willReadFrequently: true } : undefined);
  const clear = backgroundOf(spec.background).pattern === "none" ? `rgb(${backgroundRgb(spec).join(",")})` : null;
  /** Draws the sheet as it looks `time` seconds into its animations. */
  async function drawAt(time) {
    for (const [node, delays] of moving) {
      node.style.animationDelay = delays.map((delay) => `${(delay - time).toFixed(3)}s`).join(",");
      node.style.animationPlayState = "paused";
    }
    const image = await svgImage(new XMLSerializer().serializeToString(root));
    context.clearRect(0, 0, w, h);
    // Video and GIF have no transparency: a see-through sheet gets its canvas colour.
    if (clear) {
      context.fillStyle = clear;
      context.fillRect(0, 0, w, h);
    }
    context.drawImage(image, 0, 0, w, h);
  }
  return { w, h, seconds, canvas, context, drawAt, dispose: () => holder.remove() };
}

/** The volume of a document's sound, on or off (0 to 1). */
function soundVolumeOf(spec) {
  const value = spec && spec.sound;
  return value && typeof value === "object" && value.volume !== undefined ? clamp(number(value.volume, DEFAULT_VOLUME), 0, 1) : DEFAULT_VOLUME;
}
/** An audio context whose output is a track of `stream`, for the video file. */
/**
 * iPhone and iPad: a page's sound obeys the ring/silent switch unless its
 * audio session is "playback", like a video's. Play, the samples and the
 * exports ask for it.
 */
function audioSessionPlayback() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch (error) {
    // Older browsers have no audio session.
  }
}
// Safari starts a page's sound only inside a tap or click. The video export
// prepares its frames before it records, long after the click, so the audio
// context it records from is made and started in the click itself.
let exportAudio = null;
function unlockExportAudio() {
  audioSessionPlayback();
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (!exportAudio || exportAudio.state === "closed") exportAudio = new Context();
    exportAudio.resume().catch(() => {});
    // An empty sound played in the click is what wakes Safari's audio.
    const blank = exportAudio.createBufferSource();
    blank.buffer = exportAudio.createBuffer(1, 1, exportAudio.sampleRate);
    blank.connect(exportAudio.destination);
    blank.start(0);
  } catch (error) {
    // This export records without sound.
  }
}
async function soundTrack(stream) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  const shared = Boolean(exportAudio && exportAudio.state !== "closed");
  const context = shared ? exportAudio : new Context();
  if (!context.createMediaStreamDestination) {
    if (!shared) context.close().catch(() => {});
    return null;
  }
  await Promise.race([context.resume().catch(() => {}), wait(1500)]);
  // A context the browser keeps stopped would record silence: say so instead.
  if (context.state !== "running") {
    if (!shared) context.close().catch(() => {});
    return null;
  }
  const destination = context.createMediaStreamDestination();
  // A silent tone keeps the audio track sending samples from the first
  // moment, so the recorder starts at once and the sound stays in sync.
  const hush = context.createGain();
  hush.gain.value = 0;
  const tone = context.createOscillator();
  tone.connect(hush).connect(destination);
  tone.start();
  for (const track of destination.stream.getAudioTracks()) stream.addTrack(track);
  return {
    context,
    destination,
    stop() {
      try { tone.stop(); } catch (error) { /* already stopped */ }
      hush.disconnect();
      if (!shared) context.close().catch(() => {});
    },
  };
}
async function videoBlob(spec, format, progress = () => {}, { inset = null, maxSeconds = 120 } = {}) {
  // Frame by frame first: every frame exact and a real MP4, whatever the
  // machine's speed. The browser's recorder (real time) is the fallback.
  const encoded = await encodedVideo(spec, format, { inset, maxSeconds, progress }).catch((error) => {
    console.warn("GreenSystems: frame-by-frame video failed, recording in real time instead.", error);
    return null;
  });
  if (encoded) return { blob: encoded, extension: "mp4" };
  // With sound on, the motion sounds go into the file as its audio track
  // (when the browser can record one; otherwise the video stays silent).
  const timeline = soundTimeline(spec);
  const tune = musicOptions(spec);
  const sounded = timeline || tune ? videoType(true) : null;
  const type = sounded || videoType();
  if (!type) throw new Error("video");
  // The long side at 1920 px (Full HD).
  const sheet = await animatedSheet(spec, format, 1920, { inset });
  const { canvas, drawAt } = sheet;
  const seconds = Math.min(maxSeconds, sheet.seconds);
  const stream = canvas.captureStream(VIDEO_FPS);
  const audio = sounded ? await soundTrack(stream) : null;
  const recorder = new MediaRecorder(stream, { mimeType: type[0], videoBitsPerSecond: VIDEO_BITRATE });
  const chunks = [];
  recorder.ondataavailable = (event) => { if (event.data && event.data.size) chunks.push(event.data); };
  const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
  try {
    await drawAt(0);
    let started = false;
    recorder.onstart = () => { started = true; };
    recorder.start();
    // The recorder needs a moment before its first frames stick: hold the
    // opening frame briefly so the animation never starts cut. With an audio
    // track the browser may announce the start late (or only when it stops)
    // while it records all the same: hold the opening frame up to 2 s for
    // it, then go on, and never wait on it without drawing.
    const lead = performance.now();
    while (performance.now() - lead < VIDEO_LEAD * 1000 || (!started && performance.now() - lead < 2000)) {
      await drawAt(0);
      await wait(1000 / VIDEO_FPS);
    }
    const start = performance.now();
    if (audio && timeline) sounds.play(timeline, { volume: timeline.volume, context: audio.context, destination: audio.destination, at: audio.context.currentTime });
    if (audio && tune) playTune(tune, { context: audio.context, destination: audio.destination, at: audio.context.currentTime, length: seconds });
    let second = -1;
    // Each frame shows the moment the recording has reached, so the video
    // keeps its real timing even when a slow machine draws fewer frames.
    for (;;) {
      const elapsed = (performance.now() - start) / 1000;
      if (elapsed >= seconds) break;
      await drawAt(elapsed);
      if (Math.floor(elapsed) !== second) {
        second = Math.floor(elapsed);
        progress(second + 1, Math.ceil(seconds));
      }
      await wait(start + (Math.floor(elapsed * VIDEO_FPS) + 1) * (1000 / VIDEO_FPS) - performance.now());
    }
    await drawAt(seconds);
    await wait(150);
  } finally {
    sheet.dispose();
    if (recorder.state !== "inactive") recorder.stop();
  }
  await stopped;
  for (const track of stream.getTracks()) track.stop();
  if (audio) audio.stop();
  // Sound was wanted but the browser gave none: the export says so.
  return { blob: new Blob(chunks, { type: type[0].split(";")[0] }), extension: type[1], silent: Boolean(timeline || tune) && !audio };
}

// ── Video encoded frame by frame (WebCodecs) ──────────────────────────────
// Each frame is drawn at its exact moment and handed to the browser's H.264
// encoder, so the file never drops or repeats a frame, even on a slow
// machine or a busy tab. The sound is rendered offline (the same engine) and
// encoded as AAC. Both go into an MP4 written here (see mp4.js). Browsers
// without H.264 encoding, or without AAC when the sheet has sound, use the
// recorder above instead.
const VIDEO_BITRATE = 16e6;
const VIDEO_KEY_EVERY = VIDEO_FPS * 2;
const AUDIO_RATE = 48000;
const H264_PROFILES = ["avc1.64002A", "avc1.640028", "avc1.4D402A", "avc1.42E02A"];
const byteCopy = (source) => (source instanceof ArrayBuffer ? new Uint8Array(source) : new Uint8Array(source.buffer, source.byteOffset, source.byteLength)).slice();

async function h264Config(width, height) {
  if (!window.VideoEncoder || !window.VideoFrame) return null;
  for (const codec of H264_PROFILES) {
    const config = { codec, width, height, bitrate: VIDEO_BITRATE, framerate: VIDEO_FPS, avc: { format: "avc" }, latencyMode: "quality" };
    try {
      if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
    } catch (error) {
      // Try the next profile.
    }
  }
  return null;
}

async function aacEncoderConfig() {
  if (!window.AudioEncoder || !window.AudioData || !window.OfflineAudioContext) return null;
  for (const bitrate of [192000, 128000, undefined]) {
    const config = { codec: "mp4a.40.2", sampleRate: AUDIO_RATE, numberOfChannels: 2, ...(bitrate ? { bitrate } : {}) };
    try {
      if ((await AudioEncoder.isConfigSupported(config)).supported) return config;
    } catch (error) {
      // Try the next one.
    }
  }
  return null;
}

/** The motion sounds of `timeline` and the music `tune`, rendered offline: an AudioBuffer `seconds` long. */
function renderedSound(timeline, tune, seconds) {
  const offline = new OfflineAudioContext(2, Math.max(1, Math.ceil(seconds * AUDIO_RATE)), AUDIO_RATE);
  if (timeline) sounds.play(timeline, { volume: timeline.volume, context: offline, destination: offline.destination, at: 0, ahead: Infinity });
  if (tune) playTune(tune, { context: offline, destination: offline.destination, at: 0, length: seconds, ahead: Infinity });
  return offline.startRendering();
}

/** AAC frames of an AudioBuffer, for createMp4. */
async function aacTrack(buffer, config) {
  const samples = [];
  let description = null;
  let failure = null;
  let rate = AUDIO_RATE;
  let channels = 2;
  const encoder = new AudioEncoder({
    output(chunk, meta) {
      let data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      // Frames with an ADTS header (some encoders add one): the MP4 wants them bare.
      if (data.length > 9 && data[0] === 0xff && (data[1] & 0xf0) === 0xf0) data = data.slice(data[1] & 1 ? 7 : 9);
      samples.push({ data, duration: 1024 });
      const decoder = meta && meta.decoderConfig;
      if (decoder) {
        if (decoder.description) description = byteCopy(decoder.description);
        if (decoder.sampleRate) rate = decoder.sampleRate;
        if (decoder.numberOfChannels) channels = decoder.numberOfChannels;
      }
    },
    error(error) { failure = error; },
  });
  encoder.configure(config);
  const block = 4096;
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  for (let start = 0; start < buffer.length && !failure; start += block) {
    const count = Math.min(block, buffer.length - start);
    const planar = new Float32Array(count * 2);
    planar.set(left.subarray(start, start + count), 0);
    planar.set(right.subarray(start, start + count), count);
    const data = new AudioData({ format: "f32-planar", sampleRate: AUDIO_RATE, numberOfFrames: count, numberOfChannels: 2, timestamp: Math.round((start / AUDIO_RATE) * 1e6), data: planar });
    encoder.encode(data);
    data.close();
  }
  await encoder.flush();
  encoder.close();
  if (failure) throw failure;
  if (!samples.length) throw new Error("audio");
  // Only a plain AAC-LC AudioSpecificConfig (2 to 5 bytes, object type 2)
  // goes in the file as is; anything else is replaced by the standard one,
  // which iPhone's player needs to play the sound.
  const plain = description && description.length >= 2 && description.length <= 5 && description[0] >> 3 === 2;
  return { sampleRate: rate, channels, bitrate: config.bitrate || 128000, config: plain ? description : null, samples };
}

/** Waits until the encoder has room for another frame. */
function encoderRoom(encoder) {
  if (encoder.encodeQueueSize <= 4) return Promise.resolve();
  return new Promise((resolve) => {
    if (encoder.addEventListener) encoder.addEventListener("dequeue", resolve, { once: true });
    window.setTimeout(resolve, 40);
  }).then(() => encoderRoom(encoder));
}

/** The sheet as an MP4 Blob, encoded frame by frame; null where the browser cannot. */
async function encodedVideo(spec, format, { inset = null, maxSeconds = 120, progress = () => {} } = {}) {
  const timeline = soundTimeline(spec);
  const tune = musicOptions(spec);
  const audible = Boolean(timeline || tune);
  const audioConfig = audible ? await aacEncoderConfig() : null;
  // Sound or music on but no AAC encoder: the recorder keeps the sound instead.
  if (audible && !audioConfig) return null;
  const sheet = await animatedSheet(spec, format, 1920, { inset });
  const { w, h, canvas, drawAt } = sheet;
  const config = await h264Config(w, h);
  if (!config) {
    sheet.dispose();
    return null;
  }
  const seconds = Math.min(maxSeconds, sheet.seconds);
  const samples = [];
  let description = null;
  let failure = null;
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({ data, duration: 1000, key: chunk.type === "key" });
      if (meta && meta.decoderConfig && meta.decoderConfig.description) description = byteCopy(meta.decoderConfig.description);
    },
    error(error) { failure = error; },
  });
  try {
    encoder.configure(config);
    const total = Math.max(1, Math.round(seconds * VIDEO_FPS));
    let second = -1;
    for (let index = 0; index < total; index += 1) {
      if (failure) throw failure;
      await drawAt(index / VIDEO_FPS);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((index * 1e6) / VIDEO_FPS), duration: Math.round(1e6 / VIDEO_FPS) });
      encoder.encode(frame, { keyFrame: index % VIDEO_KEY_EVERY === 0 });
      frame.close();
      await encoderRoom(encoder);
      if (Math.floor(index / VIDEO_FPS) !== second) {
        second = Math.floor(index / VIDEO_FPS);
        progress(second + 1, Math.ceil(seconds));
      }
    }
    await encoder.flush();
  } finally {
    sheet.dispose();
    if (encoder.state !== "closed") encoder.close();
  }
  if (failure) throw failure;
  if (!description || !samples.length) return null;
  const audio = audible ? await aacTrack(await renderedSound(timeline, tune, seconds), audioConfig) : null;
  const file = createMp4({ video: { width: w, height: h, timescale: VIDEO_FPS * 1000, description, samples }, audio });
  return new Blob([file], { type: "video/mp4" });
}

/** Instagram Reels or Story: the sheet as a 1080 × 1920 MP4 (see `socialFormats`). */
async function socialVideo(id) {
  const social = getSocialFormat(id);
  if (!guard() || socialVideo.busy || !social) return;
  if (!videoType() && !window.VideoEncoder) return toast(t("toast.videoBad"));
  const spec = pageNow();
  socialVideo.busy = true;
  if (soundTimeline(spec) || musicOptions(spec)) unlockExportAudio();
  try {
    const { blob, extension, silent } = await videoBlob(spec, social.format, (n, total) => toast(t("toast.videoRecord", { n, total })), social);
    const name = fileName(spec, null, extension).replace(/\.(\w+)$/, `-${social.id}.$1`);
    download(name, blob);
    toast(t(silent ? "toast.videoNoAudio" : extension !== "mp4" ? "toast.socialWebm" : soundTimeline(spec) || musicOptions(spec) ? "toast.videoDone" : "toast.videoSilent", { name }));
  } catch (error) {
    toast(t("toast.videoBad"));
  } finally {
    socialVideo.busy = false;
  }
}

// ── GIF: the same frames at exact moments, for mail, chat and intranets ───
// Not in real time: each frame is drawn at its moment, read back and matched
// to one palette of up to 256 colours taken from a few sample frames. Smaller
// than video (long side 720 px, about 14 frames per second) and it loops.
const GIF_LONG_SIDE = 720;
const GIF_DELAY = 7; // hundredths of a second per frame
const GIF_SAMPLES = 6;
async function gifBlob(spec, format, progress = () => {}) {
  const sheet = await animatedSheet(spec, format, GIF_LONG_SIDE, { read: true });
  const { w, h, seconds, context, drawAt } = sheet;
  try {
    const pixels = async (time) => {
      await drawAt(time);
      return context.getImageData(0, 0, w, h).data;
    };
    const samples = [];
    for (let i = 0; i < GIF_SAMPLES; i += 1) samples.push(await pixels((seconds * i) / (GIF_SAMPLES - 1)));
    const quant = gifPalette(samples);
    const gif = createGif(w, h, quant.palette);
    const step = GIF_DELAY / 100;
    const total = Math.max(1, Math.ceil(seconds / step));
    let shown = 0;
    for (let frame = 0; frame <= total; frame += 1) {
      gif.add(quant.indexes(await pixels(Math.min(seconds, frame * step))), GIF_DELAY);
      const percent = Math.floor(((frame + 1) / (total + 1)) * 10) * 10;
      if (percent !== shown) {
        shown = percent;
        progress(percent);
        await wait(0);
      }
    }
    // Hold the finished sheet before the loop starts again.
    gif.hold(150);
    return new Blob([gif.finish()], { type: "image/gif" });
  } finally {
    sheet.dispose();
  }
}

const exporters = {
  json() {
    download(`${slugify(docNow().title)}.json`, `${JSON.stringify(docNow(), null, 2)}\n`, "application/json");
  },
  async svg() {
    if (!guard()) return;
    const spec = pageNow();
    download(fileName(spec, ui.format, "svg"), renderDiagram(spec, { fontFace: await fontCss(renderDiagram(spec)), format: ui.format }), "image/svg+xml");
  },
  async png() {
    if (!guard()) return;
    const spec = pageNow();
    try {
      const blob = await pngBlob(spec, ui.format);
      if (blob) download(fileName(spec, ui.format, "png"), blob);
    } catch (error) {
      toast(t("toast.image"));
    }
  },
  async zip() {
    if (!guard()) return;
    // Every sheet, each in its original size and in every format.
    const doc = docNow();
    const count = M.pageCount(doc);
    const formats = [null, ...exportFormats.map((format) => format.id)];
    toast(t("toast.zip", { n: count * formats.length * 2 }));
    const fontFace = await fontCss(renderDiagram(doc));
    const files = [];
    try {
      for (let index = 0; index < count; index += 1) {
        const spec = M.pageAt(doc, index);
        for (const format of formats) {
          files.push({ name: fileName(spec, format, "svg", index), data: renderDiagram(spec, { fontFace, format }) });
          const blob = await pngBlob(spec, format);
          if (blob) files.push({ name: fileName(spec, format, "png", index), data: new Uint8Array(await blob.arrayBuffer()) });
        }
      }
    } catch (error) {
      return toast(t("toast.image"));
    }
    download(`${slugify(doc.title)}${count > 1 ? "-sheets" : "-formats"}.zip`, new Blob([createZip(files)], { type: "application/zip" }));
  },
  reels: () => socialVideo("reels"),
  story: () => socialVideo("story"),
  async video() {
    if (!guard() || exporters.video.busy) return;
    if (!videoType() && !window.VideoEncoder) return toast(t("toast.videoBad"));
    const spec = pageNow();
    exporters.video.busy = true;
    if (soundTimeline(spec) || musicOptions(spec)) unlockExportAudio();
    try {
      const { blob, extension, silent } = await videoBlob(spec, ui.format, (n, total) => toast(t("toast.videoRecord", { n, total })));
      const name = fileName(spec, ui.format, extension);
      download(name, blob);
      toast(t(silent ? "toast.videoNoAudio" : soundTimeline(spec) || musicOptions(spec) ? "toast.videoDone" : "toast.videoSilent", { name }));
    } catch (error) {
      toast(t("toast.videoBad"));
    } finally {
      exporters.video.busy = false;
    }
  },
  async pdf() {
    if (!guard() || exporters.pdf.busy) return;
    const doc = docNow();
    exporters.pdf.busy = true;
    try {
      const blob = await pdfBlob(doc, ui.format, (n, total) => toast(t("toast.pdfPages", { n, total })));
      const count = M.pageCount(doc);
      const name = count > 1 ? `${slugify(doc.title)}${ui.format ? `-${formatSlug(ui.format)}` : ""}.pdf` : fileName(M.pageAt(doc, 0), ui.format, "pdf", 0);
      download(name, blob);
      toast(t("toast.pdfDone", { name }));
    } catch (error) {
      toast(t("toast.image"));
    } finally {
      exporters.pdf.busy = false;
    }
  },
  async gif() {
    if (!guard() || exporters.gif.busy) return;
    const spec = pageNow();
    exporters.gif.busy = true;
    try {
      const blob = await gifBlob(spec, ui.format, (n) => toast(t("toast.gifFrames", { n })));
      const name = fileName(spec, ui.format, "gif");
      download(name, blob);
      toast(t("toast.gifDone", { name }));
    } catch (error) {
      toast(t("toast.image"));
    } finally {
      exporters.gif.busy = false;
    }
  },
  async html() {
    if (!guard()) return;
    const spec = docNow();
    download(`${slugify(spec.title)}.html`, renderInteractive(spec, { fontFace: await fontCss(renderDiagram(spec)), musicSource: musicSourceOf(spec) }), "text/html");
  },
};
async function preview() {
  if (!guard()) return;
  const spec = docNow();
  const page = renderInteractive(spec, { fontFace: await fontCss(renderDiagram(spec)), musicSource: musicSourceOf(spec) });
  const url = URL.createObjectURL(new Blob([page], { type: "text/html" }));
  if (!window.open(url, "_blank")) toast(t("toast.popup"));
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// ── Menus ─────────────────────────────────────────────────────────────────
function closeMenu() {
  menu.hidden = true;
  $$("[aria-expanded=true]").forEach((button) => button.setAttribute("aria-expanded", "false"));
}
function openMenu(button, build, align = "right") {
  const wasOpen = !menu.hidden && menu.dataset.owner === button.dataset.act;
  closeMenu();
  if (wasOpen) return;
  menu.replaceChildren();
  build(menu);
  menu.dataset.owner = button.dataset.act;
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  const box = button.getBoundingClientRect();
  menu.style.top = "";
  menu.style.bottom = "";
  menu.style.left = "";
  menu.style.right = "";
  if (align === "status") {
    menu.style.left = `${box.left}px`;
    menu.style.bottom = `${window.innerHeight - box.top + 8}px`;
  } else {
    menu.style.top = `${box.bottom + 8}px`;
    menu.style.right = `${Math.max(8, window.innerWidth - box.right)}px`;
  }
}
function item(mark, label, data) {
  const button = el("button", "ed-item");
  button.type = "button";
  Object.assign(button.dataset, data);
  button.append(el("span", "ed-item__mark", mark), el("span", "ed-item__label", label));
  return button;
}
function formatChips() {
  const row = el("div", "ed-formats");
  for (const [value, label] of [["", t("menu.original")], ...exportFormats.map((format) => [format.id, format.id])]) {
    const chip = el("button", "ed-format", label);
    chip.type = "button";
    chip.dataset.format = value;
    chip.title = value ? `${nameOf(`format-${value}`, getFormat(value).label)} · ${getFormat(value).width}×${getFormat(value).height}` : t("menu.original");
    chip.setAttribute("aria-pressed", String((ui.format || "") === value));
    row.append(chip);
  }
  return row;
}

// ── Actions ───────────────────────────────────────────────────────────────
function selectOnly(ids) {
  ui.selection = new Set(ids);
  ui.edge = null;
}
function removeSelection() {
  if (ui.edge !== null) {
    const index = ui.edge;
    ui.edge = null;
    return commit(M.removeEdge(pageNow(), index));
  }
  if (!ui.selection.size) return;
  const ids = [...ui.selection];
  ui.selection.clear();
  commit(M.removeNodes(pageNow(), ids));
}
function duplicateSelection() {
  if (!ui.selection.size) return;
  const result = M.duplicateNodes(pageNow(), [...ui.selection]);
  selectOnly(result.ids);
  commit(result.spec);
}
function useConnector(key) {
  const entry = CONNECTORS.find(([name]) => name === key);
  if (!entry) return;
  const style = entry[1];
  const spec = pageNow();
  if (ui.edge !== null) {
    const patch = Object.fromEntries(STYLE_KEYS.map((name) => [name, undefined]));
    const next = M.updateEdge(spec, ui.edge, patch);
    Object.assign(next.edges[ui.edge], clone(style));
    toast(t("connectors.applied"));
    return commit(next);
  }
  if (ui.selection.size > 1) {
    const ids = [...ui.selection];
    let next = spec;
    for (let index = 0; index < ids.length - 1; index += 1) next = M.connect(next, ids[index], ids[index + 1], clone(style));
    const added = (next.edges || []).length - (spec.edges || []).length;
    toast(t("connectors.linked", { n: added }));
    return commit(next);
  }
  ui.connector = entry;
  for (const button of $$("[data-connector]")) button.setAttribute("aria-pressed", String(button.dataset.connector === key));
  toast(t("connectors.default", { name: nameOf(key) }));
}
function addAtCentre(type, extra = {}) {
  const size = stageSize();
  const centre = toDiagram(size.left + size.w / 2, size.top + size.h / 2);
  const offset = (ui.added % 6) * 24;
  ui.added += 1;
  const result = M.addNode(pageNow(), type, { x: centre.x + offset, y: centre.y + offset }, { grid: grid(), ...extra });
  selectOnly([result.id]);
  commit(result.spec);
}
function addItem(item) {
  if (item.startsWith("art:")) return addAtCentre("illustration", { patch: M.illustrationPatch(item.slice(4)), label: itemName(item) });
  if (item.startsWith("preset:")) {
    const key = item.slice(7);
    const entry = M.presets[key];
    return addAtCentre(entry.type, { patch: entry.patch, label: labelOf(key) || (entry.label ?? null) || labelOf(entry.type) });
  }
  addAtCentre(item, { label: labelOf(item) || (getLang() === "es" && !["metric"].includes(item) ? nameOf(item) : null) });
}
function addIcon(name) {
  if (ui.selection.size === 1) {
    const id = [...ui.selection][0];
    const node = nodeById(id);
    if (node && !["text", "line-arrow", "chart", "data-table", "matrix", "raci", "roster"].includes(node.type)) {
      toast(t("icons.set"));
      return commit(M.updateNode(pageNow(), id, { icon: name }));
    }
  }
  addAtCentre("icon", { patch: { icon: name }, label: name.replace(/-/g, " ") });
}
const actions = {
  panel(button) {
    setPanel(button.dataset.panel);
  },
  "panel-fold"() {
    setPanel(document.body.dataset.panel !== "canvas" ? "canvas" : setPanel.last || "properties");
  },
  image: () => pickImage("add"),
  "image-replace": () => pickImage("replace"),
  async "image-palette"() {
    const node = nodeById([...ui.selection][0]);
    if (!node || !node.src) return toast(t("toast.image"));
    try {
      applyExtracted(coloursOf(await loadImage(node.src)));
    } catch (error) {
      toast(t("toast.image"));
    }
  },
  undo() {
    history.undo();
    commitDoc(docNow());
  },
  redo() {
    history.redo();
    commitDoc(docNow());
  },
  /** The tools the bar is too narrow to show, and the language, in a menu. */
  more: (button) => openMenu(button, (target) => {
    const hidden = (act) => {
      const tool = $(`.ed-tools [data-act="${act}"]`);
      return tool && !tool.getClientRects().length;
    };
    const tools = [
      ["zoom-in", "+", t("tool.zoomIn")],
      ["zoom-out", "−", t("tool.zoomOut")],
      ["snap", ui.snap ? "ON" : "OFF", t("tool.snap")],
      ["tidy", "TREE", t("tool.tidy")],
      ["image", "IMG", t("tool.image")],
    ];
    for (const [act, mark, label] of tools) {
      if (!hidden(act)) continue;
      const row = item(mark, label, { act: "more-item", run: act });
      if (act === "snap") row.setAttribute("aria-pressed", String(ui.snap));
      target.append(row);
    }
    if (!$(".ed-tools .ed-lang").getClientRects().length) {
      target.append(el("p", "ed-menu__label", t("bar.language")));
      const row = el("div", "ed-lang");
      for (const [code, short, long] of languages) {
        const chip = el("button", "ed-lang__btn", short);
        chip.type = "button";
        Object.assign(chip.dataset, { act: "more-item", run: "lang", lang: code });
        chip.title = long;
        chip.setAttribute("aria-label", long);
        chip.setAttribute("aria-pressed", String(code === getLang()));
        row.append(chip);
      }
      target.append(row);
    }
  }),
  "more-item"(button) {
    closeMenu();
    if (button.dataset.run === "lang") return setLanguage(button.dataset.lang);
    actions[button.dataset.run](button);
  },
  "zoom-in": () => zoomAt(1.25),
  "zoom-out": () => zoomAt(0.8),
  fit,
  play,
  listen,
  "listen-music": listenMusic,
  snap() {
    ui.snap = !ui.snap;
    renderStatus();
  },
  tidy() {
    const next = layoutTree(pageNow());
    if (JSON.stringify(next) === JSON.stringify(pageNow())) return toast(t("toast.tidy"));
    commit(next);
    fit();
  },
  open: (button) => openMenu(button, (target) => {
    target.append(item("FILE", t("menu.openFile"), { open: "file" }), item("NEW", t("menu.empty"), { open: "new" }), el("p", "ed-menu__label", t("menu.examples")));
    for (const file of EXAMPLES) target.append(item("JSON", t(`ex.${file}`), { open: file }));
    target.append(el("p", "ed-menu__label", t("menu.templates")));
    const lang = getLang() === "es" ? "es" : "en";
    for (const id of TEMPLATES) target.append(item("9:16", t(`tpl.${id}`), { open: `templates/${lang}/${id}.json` }));
    const check = el("label", "ed-check");
    const box = el("input");
    box.type = "checkbox";
    box.checked = freshOn();
    box.dataset.freshStart = "";
    check.append(box, el("span", "", t("menu.fresh")));
    target.append(el("hr", "ed-rule"), check, el("p", "ed-hint ed-hint--small ed-menu__note", t("menu.freshHint")));
  }),
  export: (button) => openMenu(button, (target) => {
    target.append(
      el("p", "ed-menu__label", t("menu.format")),
      formatChips(),
      ...(M.isPaged(docNow()) ? [el("p", "ed-hint ed-hint--small", t("menu.sheetNote", { name: sheetLabel(ui.page) }))] : []),
      item("HTML", t("menu.html"), { export: "html" }),
      item("SVG", t("menu.svg"), { export: "svg" }),
      item("PNG", t("menu.png"), { export: "png" }),
      item("PDF", t("menu.pdf", { n: M.pageCount(docNow()) }), { export: "pdf" }),
      item("VIDEO", t("menu.video", { s: Math.round(videoSeconds(pageNow())) }), { export: "video" }),
      ...socialFormats.map((social) => item(social.id === "reels" ? "REELS" : "STORY", t(`menu.${social.id}`, { s: Math.round(Math.min(social.maxSeconds, videoSeconds(pageNow()))) }), { export: social.id })),
      item("GIF", t("menu.gif", { s: Math.round(videoSeconds(pageNow())) }), { export: "gif" }),
      item("ZIP", t("menu.zip"), { export: "zip" }),
      item("JSON", t("menu.jsonSpec"), { export: "json" }),
    );
  }),
  "sheet-format": (button) => openMenu(button, (target) => {
    const spec = pageNow();
    const width = number(spec.width, 1100);
    const height = number(spec.height, 680);
    const row = el("div", "ed-ratios");
    for (const format of exportFormats) {
      const chip = el("button", "ed-ratio");
      chip.type = "button";
      chip.dataset.sheetFormat = format.id;
      chip.title = `${nameOf(`format-${format.id}`, format.label)} · ${format.width}×${format.height}`;
      chip.setAttribute("aria-label", chip.title);
      chip.setAttribute("aria-pressed", String(format.width === width && format.height === height));
      chip.append(ratioShape(format.width, format.height, 30), el("span", "ed-ratio__id", format.id));
      row.append(chip);
    }
    const check = el("label", "ed-check");
    const box = el("input");
    box.type = "checkbox";
    box.checked = ui.fitContent !== false;
    box.dataset.fitContent = "";
    check.append(box, el("span", "", t("sheets.fit")));
    target.append(el("p", "ed-menu__label", t("sheets.format", { w: width, h: height })), row, check, el("p", "ed-hint ed-hint--small ed-menu__note", t("sheets.formatHint")));
  }, "status"),
  problems: (button) => openMenu(button, (target) => {
    const errors = JSON.parse(button.dataset.errors || "[]");
    if (!errors.length) return target.append(el("p", "ed-problem", t("status.none")));
    for (const error of errors) target.append(el("p", "ed-problem", error));
  }, "status"),
  preview,
  delete: removeSelection,
  duplicate: duplicateSelection,
  report() {
    const result = M.addReport(pageNow(), [...ui.selection][0]);
    if (!result.id) return;
    selectOnly([result.id]);
    commit(result.spec);
  },
  slide() {
    const focus = [...ui.selection];
    const count = (pageNow().slides || []).length;
    const next = M.addSlide(pageNow(), { focus, title: focus.length === 1 ? nodeById(focus[0]).label : t("slides.default", { n: count + 1 }) });
    ui.slide = next.slides.length - 1;
    setTab("slides");
    commit(next);
  },
  "slide-focus": () => commit(M.updateSlide(pageNow(), ui.slide, { focus: [...ui.selection] })),
  "slide-select"() {
    selectOnly(((pageNow().slides || [])[ui.slide] || {}).focus || []);
    renderAll();
  },
  "slide-up"() {
    if (ui.slide === 0) return;
    const next = M.moveSlide(pageNow(), ui.slide, -1);
    ui.slide -= 1;
    commit(next);
  },
  "slide-down"() {
    if (ui.slide >= (pageNow().slides || []).length - 1) return;
    const next = M.moveSlide(pageNow(), ui.slide, 1);
    ui.slide += 1;
    commit(next);
  },
  "slide-delete"() {
    const next = M.removeSlide(pageNow(), ui.slide);
    ui.slide = null;
    commit(next);
  },
  sheet: (button) => openPage(Number(button.dataset.sheet)),
  "sheet-add"() {
    const doc = docNow();
    const result = M.addPage(doc, { after: ui.page, name: t("sheets.default", { n: M.pageCount(doc) + 1 }), firstName: t("sheets.default", { n: 1 }) });
    commitDoc(result.spec);
    openPage(result.index);
    toast(t("toast.sheetAdded", { name: sheetLabel(result.index) }));
  },
  "sheet-duplicate"() {
    const doc = docNow();
    const result = M.duplicatePage(doc, ui.page, { name: t("sheets.copy", { name: sheetLabel(ui.page) }), firstName: t("sheets.default", { n: 1 }) });
    commitDoc(result.spec);
    openPage(result.index);
  },
  "sheet-left"() {
    if (ui.page === 0) return;
    commitDoc(M.movePage(docNow(), ui.page, -1));
    openPage(ui.page - 1);
  },
  "sheet-right"() {
    if (ui.page >= M.pageCount(docNow()) - 1) return;
    commitDoc(M.movePage(docNow(), ui.page, 1));
    openPage(ui.page + 1);
  },
  "sheet-delete"() {
    if (M.pageCount(docNow()) < 2) return;
    const name = sheetLabel(ui.page);
    const index = ui.page;
    commitDoc(M.removePage(docNow(), index));
    openPage(Math.max(0, index - 1));
    toast(t("toast.sheetDeleted", { name }));
  },
};

// ── Sheets: tabs under the canvas ─────────────────────────────────────────
function renderSheets() {
  const bar = $(".ed-sheets");
  if (!bar) return;
  const count = M.pageCount(docNow());
  bar.replaceChildren();
  for (let index = 0; index < count; index += 1) {
    const tab = el("button", "ed-sheet", sheetLabel(index));
    tab.type = "button";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(index === ui.page));
    tab.dataset.act = "sheet";
    tab.dataset.sheet = String(index);
    tab.title = t("sheets.open", { name: sheetLabel(index) });
    tab.addEventListener("dblclick", () => {
      const field = $('[data-key="sheetName"]', inspector);
      if (field) {
        field.focus();
        field.select();
      }
    });
    bar.append(tab);
  }
  const add = el("button", "ed-sheet ed-sheet--add");
  add.type = "button";
  add.dataset.act = "sheet-add";
  add.setAttribute("aria-label", t("sheets.add"));
  add.title = t("sheets.add");
  add.innerHTML = icon("plus", 14);
  bar.append(add);
  // The sheet's format, always in sight: 16:9, 9:16, 1:1… or its size.
  const spec = pageNow();
  const width = number(spec.width, 1100);
  const height = number(spec.height, 680);
  const format = exportFormats.find((entry) => entry.width === width && entry.height === height);
  const pill = el("button", "ed-sheet ed-sheet--format");
  pill.type = "button";
  pill.dataset.act = "sheet-format";
  pill.setAttribute("aria-expanded", String(!menu.hidden && menu.dataset.owner === "sheet-format"));
  pill.setAttribute("aria-label", t("sheets.format", { w: width, h: height }));
  pill.title = t("sheets.format", { w: width, h: height });
  pill.append(ratioShape(width, height, 14), el("span", "", format ? format.id : `${width}×${height}`));
  bar.append(pill);
}
/** A small outline with a sheet's proportions, `size` px on its long side. */
function ratioShape(width, height, size) {
  const shape = el("span", "ed-ratio__shape");
  const k = size / Math.max(width, height);
  shape.style.width = `${Math.max(4, Math.round(width * k))}px`;
  shape.style.height = `${Math.max(4, Math.round(height * k))}px`;
  return shape;
}
/** Give the sheet a format and, unless turned off, bring its content inside it. */
function applySheetFormat(id) {
  const format = getFormat(id);
  if (!format) return;
  commit(M.resizePage(pageNow(), format.width, format.height, { fit: ui.fitContent !== false }));
  fit();
  toast(t("toast.sheetFormat", { id: format.id, w: format.width, h: format.height }));
}

function setTab(name) {
  for (const tab of $$(".ed-tab")) tab.setAttribute("aria-selected", String(tab.dataset.tab === name));
  for (const pane of $$(".ed-pane")) pane.hidden = pane.dataset.pane !== name;
  if (name !== "slides" && ui.slide !== null) {
    ui.slide = null;
    drawOverlay();
  }
}

function setLanguage(lang) {
  setLang(lang);
  applyLanguage();
}
function applyLanguage() {
  translatePage();
  for (const button of $$("[data-lang]")) button.setAttribute("aria-pressed", String(button.dataset.lang === getLang()));
  inspector.dataset.signature = "";
  renderShapes();
  renderIcons();
  $('[data-pane="slides"]').dataset.count = "";
  renderAll();
}

async function openExample(file) {
  try {
    const response = await fetch(`../examples/${file}`);
    if (!response.ok) throw new Error(String(response.status));
    const spec = await response.json();
    delete spec.$schema;
    replace(spec);
  } catch (error) {
    toast(t("toast.example"));
  }
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-act],[data-add],[data-add-icon],[data-connector],[data-tab],[data-slide],[data-open],[data-export],[data-format],[data-lang],[data-sheet-format]");
  if (!target) {
    if (!event.target.closest(".ed-menu")) closeMenu();
    return;
  }
  if (target.dataset.act) return actions[target.dataset.act](target);
  if (target.dataset.format !== undefined) {
    ui.format = target.dataset.format || null;
    try {
      if (ui.format) window.localStorage.setItem(FORMAT_STORE, ui.format);
      else window.localStorage.removeItem(FORMAT_STORE);
    } catch (error) {
      // The choice still applies to this visit.
    }
    for (const chip of $$("[data-format]", menu)) chip.setAttribute("aria-pressed", String((ui.format || "") === chip.dataset.format));
    return;
  }
  if (target.dataset.lang) return setLanguage(target.dataset.lang);
  closeMenu();
  if (target.dataset.tab) return setTab(target.dataset.tab);
  if (target.dataset.sheetFormat) return applySheetFormat(target.dataset.sheetFormat);
  if (target.dataset.export) return exporters[target.dataset.export]();
  if (target.dataset.open) {
    if (target.dataset.open === "file") return $("[data-file]").click();
    if (target.dataset.open === "new") return replace({ ...M.emptySpec(), title: t("doc.untitled") });
    return openExample(target.dataset.open);
  }
  if (target.dataset.slide) {
    const index = Number(target.dataset.slide);
    ui.slide = ui.slide === index ? null : index;
    $('[data-pane="slides"]').dataset.count = "";
    renderSlides();
    return drawOverlay();
  }
  if (target.dataset.connector) return useConnector(target.dataset.connector);
  // On a phone, what you add shows up with its properties open under the canvas.
  const added = () => {
    if (!PHONE.matches) return;
    setPanel("properties");
    window.requestAnimationFrame(revealSelection);
  };
  if (target.dataset.addIcon) return (addIcon(target.dataset.addIcon), added());
  if (target.dataset.add) return target.dataset.add === "image" ? pickImage("add") : (addItem(target.dataset.add), added());
});

menu.addEventListener("change", (event) => {
  if (event.target.matches("[data-fit-content]")) ui.fitContent = event.target.checked;
  if (event.target.matches("[data-fresh-start]")) {
    try {
      if (event.target.checked) window.localStorage.setItem(FRESH_STORE, "1");
      else window.localStorage.removeItem(FRESH_STORE);
    } catch (error) {
      return toast(t("toast.freshBlocked"));
    }
    toast(t(event.target.checked ? "toast.freshOn" : "toast.freshOff"));
  }
});

// Image files dropped on the canvas or pasted become image nodes.
host.addEventListener("dragover", (event) => {
  if (![...((event.dataTransfer && event.dataTransfer.items) || [])].some((item) => item.kind === "file")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
});
host.addEventListener("drop", async (event) => {
  const files = [...((event.dataTransfer && event.dataTransfer.files) || [])].filter((file) => IMAGE_TYPES.includes(file.type));
  if (!files.length) return;
  event.preventDefault();
  const at = toDiagram(event.clientX, event.clientY);
  for (const [index, file] of files.entries()) await useImage(file, "add", { x: at.x + index * 24, y: at.y + index * 24 });
});
document.addEventListener("paste", (event) => {
  if (event.target && event.target.closest && event.target.closest("input,textarea,select,[contenteditable]")) return;
  const file = [...((event.clipboardData && event.clipboardData.files) || [])].find((item) => IMAGE_TYPES.includes(item.type));
  if (!file) return;
  event.preventDefault();
  useImage(file, "add");
});

$("[data-file]").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    const spec = JSON.parse(await file.text());
    if (!spec || !(Array.isArray(spec.nodes) || Array.isArray(spec.pages))) throw new Error("nodes");
    delete spec.$schema;
    replace(spec);
  } catch (error) {
    toast(t("toast.file"));
  }
});
$("[data-field=title]").addEventListener("change", (event) => {
  commit({ ...clone(pageNow()), title: event.target.value.trim() || t("doc.untitled") });
});

// ── Pointer on the canvas ─────────────────────────────────────────────────
// Two fingers pinch to zoom and drag to pan; one finger works like the mouse.
const fingers = new Map();
let pinch = null;
function fingerSpan() {
  const [a, b] = [...fingers.values()];
  return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
function startPinch() {
  const span = fingerSpan();
  ui.gesture = null;
  ui.wire = null;
  host.classList.remove("is-panning");
  if (ui.draft) {
    ui.draft = null;
    renderCanvas();
  }
  pinch = { ...span, view: ui.view, k: scale() };
}
function movePinch() {
  const span = fingerSpan();
  const size = stageSize();
  const next = clamp(pinch.k * (span.d / pinch.d), 0.1, 8);
  const ux = pinch.view.x + (pinch.x - size.left) / pinch.k;
  const uy = pinch.view.y + (pinch.y - size.top) / pinch.k;
  applyView({ x: ux - (span.x - size.left) / next, y: uy - (span.y - size.top) / next, w: size.w / next, h: size.h / next });
}
function liftFinger(event) {
  if (!fingers.delete(event.pointerId)) return;
  if (pinch && fingers.size < 2) {
    pinch = null;
    ui.gesture = null;
  }
}
/**
 * Keeps the pointer's moves on the canvas. A pointer that already ended (a
 * very quick tap, a touch the browser cancelled) cannot be captured: ignore it.
 */
function capture(pointerId) {
  try {
    host.setPointerCapture(pointerId);
  } catch (error) {
    // Nothing to keep: the gesture still works without capture.
  }
}
host.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") {
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 2) {
      capture(event.pointerId);
      return startPinch();
    }
    if (fingers.size > 2 || pinch) return;
  }
  if (event.button !== 0) return;
  closeMenu();
  if (document.activeElement && document.activeElement !== host && document.activeElement.blur) document.activeElement.blur();
  const point = toDiagram(event.clientX, event.clientY);
  const handle = event.target.closest("[data-handle]");
  const nodeEl = event.target.closest("[data-node]");
  const edgeEl = event.target.closest("[data-edge]");
  capture(event.pointerId);
  if (handle) {
    const id = [...ui.selection][0];
    ui.gesture = { kind: handle.dataset.handle, id, start: point, box: boxOf(nodeById(id)) };
    return;
  }
  if (nodeEl) {
    const id = nodeEl.getAttribute("data-node");
    if (event.shiftKey) {
      if (ui.selection.has(id)) ui.selection.delete(id);
      else ui.selection.add(id);
      ui.edge = null;
    } else if (!ui.selection.has(id)) {
      selectOnly([id]);
    }
    ui.gesture = { kind: "move", start: point, moved: false };
    renderAll();
    return;
  }
  if (edgeEl) {
    ui.selection.clear();
    ui.edge = Number(edgeEl.getAttribute("data-edge"));
    ui.gesture = null;
    renderAll();
    return;
  }
  ui.gesture = { kind: "pan", x: event.clientX, y: event.clientY, view: ui.view, moved: false };
});
host.addEventListener("pointermove", (event) => {
  if (fingers.has(event.pointerId)) {
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch && fingers.size >= 2) return movePinch();
  }
  const point = toDiagram(event.clientX, event.clientY);
  $("[data-cursor]").textContent = t("status.cursor", { x: Math.round(point.x), y: Math.round(point.y), g: grid() });
  const gesture = ui.gesture;
  if (!gesture) return;
  const dx = point.x - (gesture.start ? gesture.start.x : 0);
  const dy = point.y - (gesture.start ? gesture.start.y : 0);
  if (gesture.kind === "pan") {
    const px = event.clientX - gesture.x;
    const py = event.clientY - gesture.y;
    if (!gesture.moved && Math.hypot(px, py) < 4) return;
    gesture.moved = true;
    host.classList.add("is-panning");
    const k = stageSize().w / gesture.view.w;
    applyView({ x: gesture.view.x - px / k, y: gesture.view.y - py / k, w: gesture.view.w, h: gesture.view.h });
  } else if (gesture.kind === "move") {
    if (!gesture.moved && Math.hypot(dx, dy) * scale() < 4) return;
    gesture.moved = true;
    ui.draft = M.moveNodes(pageNow(), [...ui.selection], dx, dy, { grid: grid() });
    renderCanvas();
  } else if (gesture.kind === "resize") {
    ui.draft = M.resizeNode(pageNow(), gesture.id, gesture.box.w + dx, gesture.box.h + dy, { grid: grid() });
    renderCanvas();
  } else if (gesture.kind === "connect") {
    ui.wire = { from: { x: gesture.box.x + gesture.box.w / 2, y: gesture.box.y + gesture.box.h / 2 }, to: point };
    drawOverlay();
  }
});
function endGesture(event) {
  const gesture = ui.gesture;
  ui.gesture = null;
  host.classList.remove("is-panning");
  if (host.hasPointerCapture(event.pointerId)) {
    try {
      host.releasePointerCapture(event.pointerId);
    } catch (error) {
      // Already released.
    }
  }
  if (!gesture) return;
  if (gesture.kind === "pan") {
    if (!gesture.moved && (ui.selection.size || ui.edge !== null)) {
      ui.selection.clear();
      ui.edge = null;
      renderAll();
    }
  } else if (gesture.kind === "connect") {
    ui.wire = null;
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const targetEl = under && under.closest("[data-node]");
    const target = targetEl && stage.contains(targetEl) ? targetEl.getAttribute("data-node") : null;
    if (target && target !== gesture.id) {
      const next = M.connect(pageNow(), gesture.id, target, clone(ui.connector[1]));
      ui.selection.clear();
      ui.edge = next.edges.findIndex((edge) => edge.from === gesture.id && edge.to === target);
      commit(next);
    } else {
      drawOverlay();
    }
  } else if (ui.draft) {
    commit(ui.draft);
  }
}
host.addEventListener("pointerup", (event) => {
  liftFinger(event);
  endGesture(event);
});
host.addEventListener("pointercancel", (event) => {
  liftFinger(event);
  endGesture(event);
});
host.addEventListener("wheel", (event) => {
  event.preventDefault();
  zoomAt(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0018)), event.clientX, event.clientY);
}, { passive: false });
host.addEventListener("dblclick", (event) => {
  if (!event.target.closest("[data-node]")) return;
  if (PHONE.matches) setPanel("properties");
  const label = $('[data-key="label"]', inspector);
  if (label) {
    label.focus();
    label.select();
  }
});

// ── Keyboard ──────────────────────────────────────────────────────────────
document.addEventListener("keydown", (event) => {
  const typing = event.target.matches && event.target.matches("input,textarea,select");
  const key = event.key;
  if (key === "Escape") {
    if (!menu.hidden) return closeMenu();
    if (typing) return event.target.blur();
    ui.selection.clear();
    ui.edge = null;
    return renderAll();
  }
  if (event.ctrlKey || event.metaKey) {
    const letter = key.toLowerCase();
    if (letter === "s") {
      event.preventDefault();
      return exporters.json();
    }
    if (typing) return;
    if (letter === "z") {
      event.preventDefault();
      return event.shiftKey ? actions.redo() : actions.undo();
    }
    if (letter === "y") {
      event.preventDefault();
      return actions.redo();
    }
    if (letter === "d") {
      event.preventDefault();
      return duplicateSelection();
    }
    if (letter === "a") {
      event.preventDefault();
      selectOnly((pageNow().nodes || []).map((node) => node.id));
      return renderAll();
    }
    return;
  }
  if (typing || event.altKey) return;
  if (key === "Delete" || key === "Backspace") {
    event.preventDefault();
    return removeSelection();
  }
  if (key.startsWith("Arrow") && ui.selection.size) {
    event.preventDefault();
    const stepSize = (event.shiftKey ? 5 : 1) * M.GRID;
    const dx = key === "ArrowLeft" ? -stepSize : key === "ArrowRight" ? stepSize : 0;
    const dy = key === "ArrowUp" ? -stepSize : key === "ArrowDown" ? stepSize : 0;
    return commit(M.moveNodes(pageNow(), [...ui.selection], dx, dy, { grid: 1 }));
  }
  if (key === "+" || key === "=") return zoomAt(1.25);
  if (key === "-") return zoomAt(0.8);
  if (key === "0") return fit();
  if (key === "p" || key === "P") return play();
  if (key === "i" || key === "I") return pickImage("add");
});

// ── Start ─────────────────────────────────────────────────────────────────
for (const slot of $$("[data-icon]")) slot.innerHTML = icon(slot.dataset.icon);
const iconList = el("datalist");
iconList.id = "ed-icons";
for (const name of iconNames) {
  const option = el("option");
  option.value = name;
  iconList.append(option);
}
document.body.append(iconList);
const switcher = $("[data-languages]");
for (const [code, short, long] of languages) {
  const button = el("button", "ed-lang__btn", short);
  button.type = "button";
  button.dataset.lang = code;
  button.title = long;
  button.setAttribute("aria-label", long);
  switcher.append(button);
}
applyLanguage();
fit();
// The canvas keeps its zoom and its centre when the window or an open panel
// changes its size, so what you were looking at stays in view.
let resizeTimer = 0;
const keepZoom = () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (!ui.view || !host.isConnected) return;
    const k = ui.k || scale();
    const size = stageSize();
    const cx = ui.view.x + ui.view.w / 2;
    const cy = ui.view.y + ui.view.h / 2;
    applyView({ x: cx - size.w / k / 2, y: cy - size.h / k / 2, w: size.w / k, h: size.h / k });
  }, 80);
};
if (window.ResizeObserver) new ResizeObserver(keepZoom).observe(host);
else window.addEventListener("resize", keepZoom);
if (!load() && !freshStart) openExample(EXAMPLES[0]);
loadFileFonts();
loadFileTunes();
document.documentElement.setAttribute("data-editor", "ready");
