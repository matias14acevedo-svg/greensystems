// Motion sounds: when each text, element, connector and illustration appears,
// and which synthesized sound it makes. Pure string work, so it runs in Node
// and in the browser alike; `src/interactive/sound.js` plays the result.
//
// The timeline is read from the rendered markup itself (the same
// `animation-delay` and `animation-duration` the SVG plays), so sound and
// picture cannot drift apart, in the editor, the video and the interactive page.
import { renderDiagram } from "./render.js";
import { toNumber, clamp } from "../svg/utils.js";

/** The sounds, all made in code with Web Audio: no audio files. */
export const soundKinds = [
  { id: "pop", meaning: "An element appears", usage: "Cards, shapes, icons and anything that reveals." },
  { id: "tick", meaning: "A key press", usage: "Letters typed one by one (type, scramble) and terminal lines." },
  { id: "soft", meaning: "A soft tap", usage: "Words or sentences fading or inking in." },
  { id: "whoosh", meaning: "Air moving", usage: "Text that rises, splits, slides (mask, marquee)." },
  { id: "pulse", meaning: "A low thump", usage: "Text that swells in weight." },
  { id: "sweep", meaning: "A rising tone", usage: "A connector drawing its line." },
  { id: "zip", meaning: "A quick zip", usage: "A connector starting its loop (flow, dash, travel, pulse, node)." },
  { id: "hum", meaning: "An electric hum", usage: "A neon connector lighting up." },
  { id: "trace", meaning: "A pen on paper", usage: "An illustration tracing its lines." },
  { id: "spark", meaning: "A bright ping", usage: "An illustration lighting its accent fills." },
  { id: "beep", meaning: "Two short beeps", usage: "Lights and ports of an illustration starting to blink." },
  { id: "whirr", meaning: "A motor spinning up", usage: "Fans, dishes and other moving parts of an illustration." },
];
export const soundKindIds = soundKinds.map((kind) => kind.id);

/**
 * The character of the sounds: the same moments, played another way.
 * `typing: false` styles leave letters and terminal lines silent unless the
 * document asks for typing (`"typing": true`).
 */
export const soundStyles = [
  { id: "technical", typing: true, meaning: "Clean synthesized blips and sweeps (the default)", usage: "Systems, networks, terminals, technical diagrams." },
  { id: "serious", typing: true, meaning: "Low, muted thuds, a dark air and a deep bell", usage: "Reports, incidents, security and formal announcements." },
  { id: "corporate", typing: true, meaning: "Soft marimba notes and light chimes", usage: "Company presentations, processes, onboarding." },
  { id: "cheerful", typing: true, meaning: "Bubbly pops, climbing notes and a glockenspiel", usage: "Celebrations, launches, training and social posts." },
  { id: "minimal", typing: false, meaning: "Short, quiet sine taps, barely there", usage: "Clean layouts, dashboards, long presentations." },
  { id: "calm", typing: false, meaning: "Slow, airy notes and warm pads", usage: "Wellbeing, health, guides and reassuring messages." },
  { id: "cinematic", typing: false, meaning: "Impacts, risers and low booms, like a trailer", usage: "Openings, reveals, big launches." },
  { id: "elegant", typing: false, meaning: "Bells and soft piano-like notes", usage: "Institutional messages, awards, invitations." },
  { id: "retro", typing: true, meaning: "Square-wave blips like an old 8-bit console", usage: "Games, nostalgia, playful technical posts." },
  { id: "futuristic", typing: true, meaning: "Chirps, laser glides and warbling drones", usage: "Innovation, AI, data and science fiction." },
  { id: "interface", typing: true, meaning: "Soft app clicks, notification blips and confirmation tones", usage: "Product demos, tutorials, apps and screens." },
  { id: "glass", typing: true, meaning: "Crystal clinks, glassy chimes and shimmering sweeps", usage: "Clean modern brands, premium products, design showcases." },
  { id: "wood", typing: true, meaning: "Wooden knocks, kalimba notes and a shaker", usage: "Nature, sustainability, education, community." },
  { id: "water", typing: false, meaning: "Droplets, bubbles and soft liquid swirls", usage: "Wellbeing, health, environment, calm messages." },
  { id: "industrial", typing: true, meaning: "Metallic clanks, hydraulic hisses and machine motors", usage: "Construction, engineering, manufacturing, logistics, safety." },
  { id: "typewriter", typing: true, meaning: "Typewriter keys, a carriage return and its bell, paper", usage: "Documents, news, letters, stories, editorial posts." },
  { id: "alert", typing: true, meaning: "Sharp beeps, siren sweeps and warning tones", usage: "Incidents, outages, security alerts, urgent notices." },
  { id: "space", typing: false, meaning: "Sonar pings with echoes, wide drones and slow shimmers", usage: "Science, space, data, vision and mission statements." },
  { id: "cartoon", typing: false, meaning: "Boings, slide whistles, squeaks and pops", usage: "Kids, games, humour, playful informal posts." },
  { id: "lofi", typing: false, meaning: "Muffled keys, warm detuned notes and vinyl crackle", usage: "Study, relaxed explainers, culture, informal stories." },
];
export const soundStyleIds = soundStyles.map((style) => style.id);
export const DEFAULT_STYLE = "technical";

export const DEFAULT_VOLUME = 0.7;
/** At most this many sounds in one timeline; the rest are dropped evenly. */
export const MAX_CUES = 600;
/** Two ticks of one element never come closer than this (seconds). */
const MIN_GAP = { tick: 0.035, soft: 0.06, pulse: 0.08, whoosh: 0.12, pop: 0.08, sweep: 0.1, zip: 0.1, hum: 0.1, trace: 0.1, spark: 0.1, beep: 0.1, whirr: 0.1 };

/**
 * The document's sound settings, or null when sound is off. Off by default:
 * `"sound": true` or `"sound": { "volume": 0.7 }` turns it on.
 */
export function soundOptions(spec) {
  const value = spec && spec.sound;
  if (value === true) return soundSettings(spec);
  // An object turns it on; `"enabled": false` keeps the settings but mutes.
  if (!value || typeof value !== "object" || Array.isArray(value) || value.enabled === false) return null;
  return soundSettings(spec);
}

/** Whether a style types (ticks for letters and terminal lines) unless told otherwise. */
export const styleTypes = (style) => (soundStyles.find((entry) => entry.id === style) || soundStyles[0]).typing;

/** The document's volume, style and typing, whether its sound is on or off. */
export function soundSettings(spec) {
  const value = spec && spec.sound;
  const object = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const style = soundStyleIds.includes(object.style) ? object.style : DEFAULT_STYLE;
  return {
    volume: clamp(toNumber(object.volume, DEFAULT_VOLUME), 0, 1),
    style,
    typing: typeof object.typing === "boolean" ? object.typing : styleTypes(style),
  };
}

/** Every kind of sound once, in order, to hear a style (the editor's Listen). */
export function soundSample(style = DEFAULT_STYLE, volume = DEFAULT_VOLUME, typing = styleTypes(style)) {
  const extra = { tick: { d: 0.3, n: 5 }, whoosh: { d: 0.6 }, sweep: { d: 0.7 }, trace: { d: 0.9 } };
  let t = 0;
  const cues = soundKindIds.filter((k) => typing || k !== "tick").map((k) => {
    const cue = { t: round(t), k, ...(extra[k] || {}) };
    t += Math.max(0.42, (cue.d || 0) + 0.15);
    return cue;
  });
  return { volume, style: soundStyleIds.includes(style) ? style : DEFAULT_STYLE, cues, length: round(t) };
}

const OPEN_TAG = /<([a-zA-Z][\w:-]*)\b([^>]*)>/g;
const ART_BLINK = ["blink", "pulse", "charge", "wink"];
const ART_SPIN = ["spin", "slow", "turn", "sweep", "float", "wiggle", "scan"];
const LOOPS = ["flow", "dash", "travel", "pulse", "node"];
/** Default durations of the motion classes (components.js), for tags without their own. */
const DEFAULTS = { reveal: 0.6, draw: 4.6, grow: 0.7, stretch: 0.9, arc: 1, fade: 0.6, row: 0.45, type: 1, "text-fade": 0.5, "text-ink": 0.8, "text-type": 0.01, "text-rise": 0.6, "text-split": 0.7, "text-weight": 0.9 };

function seconds(style, property) {
  const match = new RegExp(`${property}\\s*:\\s*(-?[\\d.]+)(m?s)`).exec(style);
  if (!match) return null;
  return Number(match[1]) * (match[2] === "ms" ? 0.001 : 1);
}

/** Every animated tag of a piece of markup: its motion classes, start and length. */
function animatedTags(markup) {
  const out = [];
  for (const match of markup.matchAll(OPEN_TAG)) {
    const attributes = match[2];
    const className = (/\sclass="([^"]*)"/.exec(attributes) || [])[1] || "";
    if (!className.includes("dt-anim-")) continue;
    const style = (/\sstyle="([^"]*)"/.exec(attributes) || [])[1] || "";
    const motions = className.split(/\s+/).filter((name) => name.startsWith("dt-anim-")).map((name) => name.slice(8));
    const motion = motions.find((name) => name !== "text") || motions[0];
    const steps = (/steps\((\d+)/.exec(style) || [])[1];
    out.push({
      motion,
      delay: Math.max(0, seconds(style, "animation-delay") ?? 0),
      duration: seconds(style, "animation-duration") ?? DEFAULTS[motion] ?? 0.5,
      steps: steps ? Number(steps) : null,
    });
  }
  return out;
}

const round = (value) => Math.round(value * 1000) / 1000;

/** Sounds of one node or edge, from its markup (see `renderDiagram({ cues })`). */
export function elementCues(entry) {
  const tags = animatedTags(entry.markup);
  if (!tags.length) return [];
  const cues = [];
  const add = (k, t, extra = {}) => cues.push({ k, t: round(t), ...extra });
  const first = (list) => (list.length ? Math.min(...list.map((tag) => tag.delay)) : null);
  const of = (name) => tags.filter((tag) => tag.motion === name);

  if (entry.kind === "edge") {
    for (const tag of of("draw")) add("sweep", tag.delay, { d: round(tag.duration) });
    const loop = first(tags.filter((tag) => LOOPS.includes(tag.motion)));
    if (loop !== null) add("zip", loop);
    if (entry.neon && cues.length) add("hum", Math.min(...cues.map((cue) => cue.t)));
    return thin(cues);
  }

  const illustration = entry.type === "illustration";
  // Text: letters tick, words and sentences tap, blocks move air.
  const lifts = of("text-rise");
  for (const tag of lifts) add("whoosh", tag.delay, { d: round(tag.duration) });
  if (!lifts.length) {
    for (const tag of of("text-fade")) add("soft", tag.delay);
    for (const tag of of("text-ink")) add("soft", tag.delay);
  }
  for (const tag of of("text-type")) add("tick", tag.delay);
  for (const tag of of("text-weight")) add("pulse", tag.delay);
  for (const tag of of("text-split")) add("whoosh", tag.delay, { d: round(tag.duration) });
  for (const tag of of("text-marquee")) add("whoosh", tag.delay, { d: 0.6 });
  // Terminal lines: one tick per character the mask uncovers.
  for (const tag of of("type")) {
    const count = clamp(tag.steps || Math.round(tag.duration / 0.06), 1, 48);
    add("tick", tag.delay, { d: round(tag.duration), n: count });
  }

  const draws = of("draw");
  const appears = of("appear");
  if (illustration) {
    if (draws.length) {
      const start = first(draws);
      const end = Math.max(...draws.map((tag) => tag.delay + tag.duration));
      add("trace", start, { d: round(end - start) });
    }
    if (appears.length) add("spark", first(appears));
    const blink = first(tags.filter((tag) => ART_BLINK.includes(tag.motion.replace(/^art-/, "")) && tag.motion.startsWith("art-")));
    if (blink !== null) add("beep", blink);
    const spin = first(tags.filter((tag) => ART_SPIN.includes(tag.motion.replace(/^art-/, "")) && tag.motion.startsWith("art-")));
    if (spin !== null) add("whirr", spin);
  } else {
    for (const tag of draws) add("sweep", tag.delay, { d: round(tag.duration) });
    for (const tag of appears) add("pop", tag.delay, { g: 0.6 });
    // Charts and tables building in: bars pop one by one, a progress bar and
    // a donut's ring sweep, table rows tap.
    for (const tag of of("grow")) add("pop", tag.delay, { g: 0.5 });
    for (const tag of of("stretch")) add("sweep", tag.delay, { d: round(tag.duration), g: 0.7 });
    const arcs = of("arc");
    if (arcs.length) {
      const start = first(arcs);
      add("sweep", start, { d: round(Math.max(...arcs.map((tag) => tag.delay + tag.duration)) - start) });
    }
    for (const tag of of("row")) add("soft", tag.delay);
  }

  // The element itself appears: a pop, unless its own sounds start right then.
  for (const tag of of("reveal")) {
    if (!cues.some((cue) => cue.t >= tag.delay - 0.05 && cue.t <= tag.delay + 0.25)) add("pop", tag.delay);
  }
  return thin(cues);
}

/** Drops sounds of the same kind that come too close together. */
function thin(cues) {
  const last = {};
  return cues
    .sort((a, b) => a.t - b.t)
    .filter((cue) => {
      const gap = MIN_GAP[cue.k] || 0;
      if (last[cue.k] !== undefined && cue.t - last[cue.k] < gap) return false;
      last[cue.k] = cue.t;
      return true;
    });
}

/**
 * The sound timeline of a specification: `{ volume, style, typing, cues, length }`, with
 * `cues` sorted by time as `{ t, k, d?, n?, g? }` (seconds, sound kind,
 * length, repeats over the length, gain). `null` when the document's sound is
 * off. A node or edge with `"sound": false` stays silent.
 * `force: true` builds the timeline even with sound off (for tests and editors).
 */
export function soundTimeline(spec = {}, { force = false } = {}) {
  const options = soundOptions(spec) || (force ? soundSettings(spec) : null);
  if (!options) return null;
  const entries = [];
  renderDiagram(spec, { cues: entries });
  let cues = [];
  for (const entry of entries) {
    if (entry.raw && entry.raw.sound === false) continue;
    cues.push(...elementCues(entry));
  }
  // Styles without typing (or `"typing": false`) leave letters and terminal lines silent.
  if (!options.typing) cues = cues.filter((cue) => cue.k !== "tick");
  cues.sort((a, b) => a.t - b.t || soundKindIds.indexOf(a.k) - soundKindIds.indexOf(b.k));
  if (cues.length > MAX_CUES) {
    const keep = cues.length / MAX_CUES;
    cues = cues.filter((_, index) => Math.floor(index % keep) === 0).slice(0, MAX_CUES);
  }
  const length = cues.reduce((end, cue) => Math.max(end, cue.t + (cue.d || 0.3)), 0);
  return { volume: options.volume, style: options.style, typing: options.typing, cues, length: round(length) };
}
