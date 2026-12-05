// Motion sounds: the timeline read from the rendered animations, its settings,
// the interactive export and the Web Audio engine (with a stand-in context).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { MAX_CUES, soundKindIds, soundOptions, soundSample, soundStyleIds, soundStyles, soundTimeline, styleTypes } from "../src/generator/sound.js";
import { soundEngine } from "../src/interactive/sound.js";
import { buildSequence } from "../src/generator/render.js";
import { renderInteractive, interactiveData } from "../src/generator/interactive.js";
import { validateSpec } from "../src/generator/validate.js";
import { documentKeys, pageSpec } from "../src/generator/pages.js";

const schema = JSON.parse(fs.readFileSync("schema/diagram.schema.json", "utf8"));
const base = { title: "Sound", width: 900, height: 500 };
const kinds = (timeline) => timeline.cues.map((cue) => cue.k);

test("sound is off by default and the document turns it on", () => {
  assert.equal(soundOptions({}), null);
  assert.equal(soundOptions({ sound: false }), null);
  assert.equal(soundOptions({ sound: { enabled: false, volume: 0.4 } }), null);
  assert.deepEqual(soundOptions({ sound: true }), { volume: 0.7, style: "technical", typing: true });
  assert.deepEqual(soundOptions({ sound: { volume: 0.4 } }), { volume: 0.4, style: "technical", typing: true });
  assert.deepEqual(soundOptions({ sound: { volume: 3 } }), { volume: 1, style: "technical", typing: true });
  assert.deepEqual(soundOptions({ sound: { style: "cheerful" } }), { volume: 0.7, style: "cheerful", typing: true });
  assert.deepEqual(soundOptions({ sound: { style: "calm" } }), { volume: 0.7, style: "calm", typing: false });
  assert.deepEqual(soundOptions({ sound: { style: "calm", typing: true } }), { volume: 0.7, style: "calm", typing: true });
  assert.equal(soundTimeline({ ...base, nodes: [{ id: "a", label: "A", animate: "reveal" }] }), null);
});

test("elements, connectors and their timing follow the build choreography", () => {
  const spec = {
    ...base, sound: true, motion: { preset: "build", step: 0.6 },
    nodes: [{ id: "a", label: "A", x: 20, y: 20 }, { id: "b", label: "B", x: 300, y: 20 }, { id: "c", label: "C", x: 600, y: 20 }],
    edges: [{ from: "a", to: "b" }, { from: "b", to: "c" }],
  };
  const sequence = buildSequence(spec.nodes.map((node) => ({ id: node.id })), spec.edges, spec.motion);
  const timeline = soundTimeline(spec);
  const pops = timeline.cues.filter((cue) => cue.k === "pop").map((cue) => cue.t);
  assert.deepEqual(pops, ["a", "b", "c"].map((id) => sequence.nodeDelay(id)));
  const sweeps = timeline.cues.filter((cue) => cue.k === "sweep");
  assert.deepEqual(sweeps.map((cue) => cue.t), spec.edges.map((edge) => sequence.edgeDelay(edge)));
  for (const cue of sweeps) assert.equal(cue.d, sequence.edgeDuration);
  assert.deepEqual(timeline.cues.map((cue) => cue.t), [...timeline.cues.map((cue) => cue.t)].sort((x, y) => x - y), "sorted by time");
  assert.equal(timeline.volume, 0.7);
  assert.ok(timeline.length >= Math.max(...timeline.cues.map((cue) => cue.t)));
});

test("text effects make their own sounds: letters tick, blocks move air, weight thumps", () => {
  const text = (id, y, label, textMotion) => ({ id, type: "text", label, textMotion, x: 20, y, width: 600, height: 60 });
  const timeline = soundTimeline({
    ...base, sound: true,
    nodes: [
      text("a", 20, "Hola", { by: "letter", effect: "type", step: 0.1 }),
      text("b", 100, "Uno dos", { by: "word", effect: "rise", delay: 2 }),
      text("c", 200, "Peso variable", { by: "word", effect: "weight", delay: 3 }),
      text("d", 300, "Suave", { by: "word", effect: "fade", delay: 4 }),
    ],
  });
  const at = (kind) => timeline.cues.filter((cue) => cue.k === kind).map((cue) => cue.t);
  assert.deepEqual(at("tick"), [0, 0.1, 0.2, 0.3]);
  assert.deepEqual(at("whoosh"), [2]);
  assert.deepEqual(at("pulse"), [3, 3.12]);
  assert.deepEqual(at("soft"), [4]);
});

test("illustrations trace, light up and start their moving parts with sound", () => {
  const art = (id, name, x) => ({ id, type: "illustration", art: name, draw: true, live: true, delay: 0.5, duration: 2, x, y: 20, width: 260, height: 200 });
  const ports = { ...art("s", "switch-8", 600), ports: [1, 2] };
  const timeline = soundTimeline({ ...base, sound: true, nodes: [art("f", "fan", 20), art("p", "pc-tower", 300), ports] });
  const of = (kind) => timeline.cues.filter((cue) => cue.k === kind);
  assert.equal(of("trace").length, 3, "one tracing sound per drawing");
  for (const cue of of("trace")) {
    assert.equal(cue.t, 0.5);
    assert.ok(cue.d > 1 && cue.d <= 2, `trace lasts the drawing: ${cue.d}`);
  }
  assert.ok(of("whirr").some((cue) => cue.t === 2.5), "the fan spins up after the drawing");
  assert.ok(of("beep").length >= 2, "blinking lights and lit ports beep");
  assert.ok(of("spark").length >= 1, "accent fills ping when they light");
  // A still drawing makes no sound.
  assert.equal(soundTimeline({ ...base, sound: true, nodes: [{ ...art("x", "fan", 20), draw: false, live: false }] }).cues.length, 0);
});

test("neon connectors hum and terminal lines type; sound: false keeps one element silent", () => {
  const nodes = [{ id: "a", label: "A", x: 20, y: 20 }, { id: "b", label: "B", x: 400, y: 20 }];
  const lit = soundTimeline({ ...base, sound: true, nodes, edges: [{ from: "a", to: "b", animate: "draw", neon: "accent" }] });
  assert.deepEqual(kinds(lit), ["sweep", "hum"], "one sweep even though neon draws two lines");
  const quiet = soundTimeline({ ...base, sound: true, nodes, edges: [{ from: "a", to: "b", animate: "draw", neon: "accent", sound: false }] });
  assert.equal(quiet.cues.length, 0);
  const muted = soundTimeline({ ...base, sound: true, nodes: [{ ...nodes[0], animate: "reveal", sound: false }, { ...nodes[1], animate: "reveal" }] });
  assert.deepEqual(kinds(muted), ["pop"]);
  const terminal = soundTimeline(JSON.parse(fs.readFileSync("examples/terminal-windows.json", "utf8")), { force: true });
  const typed = terminal.cues.filter((cue) => cue.k === "tick" && cue.n > 1);
  assert.ok(typed.length > 0, "terminal lines tick once per character");
  for (const cue of terminal.cues) assert.ok(soundKindIds.includes(cue.k), cue.k);
});

test("a long timeline is capped", () => {
  const nodes = Array.from({ length: 30 }, (_, index) => ({
    id: `t${index}`, type: "text", label: "abcdefghijklmnopqrstuvwxyz abcdefghijklmnopqrstuvwxyz", textMotion: { by: "letter", effect: "type", step: 0.04 },
    x: 0, y: index * 40, width: 900, height: 40,
  }));
  const timeline = soundTimeline({ ...base, height: 1300, sound: true, nodes });
  assert.ok(timeline.cues.length <= MAX_CUES, `${timeline.cues.length}`);
});

test("the sound settings validate and live on the document", () => {
  const nodes = [{ id: "a", label: "A", sound: false }];
  assert.equal(validateSpec({ ...base, nodes, sound: true }).ok, true);
  assert.equal(validateSpec({ ...base, nodes, sound: { volume: 0.5, enabled: true } }).ok, true);
  assert.equal(validateSpec({ ...base, nodes, sound: { volume: 2 } }).ok, false);
  assert.equal(validateSpec({ ...base, nodes, sound: { loud: true } }).ok, false);
  for (const style of soundStyleIds) assert.equal(validateSpec({ ...base, nodes, sound: { style } }).ok, true, style);
  assert.equal(validateSpec({ ...base, nodes, sound: { style: "elegant", typing: true } }).ok, true);
  assert.equal(validateSpec({ ...base, nodes, sound: { typing: "no" } }).ok, false);
  assert.equal(schema.$defs.sound.oneOf[1].properties.typing.type, "boolean");
  assert.equal(validateSpec({ ...base, nodes, sound: { style: "loud" } }).ok, false);
  assert.deepEqual(schema.$defs.sound.oneOf[1].properties.style.enum, soundStyleIds);
  assert.equal(validateSpec({ ...base, nodes, sound: "on" }).ok, false);
  assert.equal(validateSpec({ ...base, nodes: [{ id: "a", label: "A", sound: "no" }] }).ok, false);
  assert.ok(documentKeys.includes("sound"));
  const doc = { title: "Sheets", sound: { volume: 0.3 }, pages: [{ nodes }, { nodes }] };
  assert.equal(validateSpec(doc).ok, true, JSON.stringify(validateSpec(doc).errors));
  assert.deepEqual(pageSpec(doc, 1).sound, { volume: 0.3 });
  assert.equal(validateSpec({ title: "Sheets", pages: [{ nodes, sound: true }] }).ok, false, "a sheet cannot carry its own sound");
  assert.equal(schema.properties.sound.$ref, "#/$defs/sound");
  assert.equal(schema.$defs.node.properties.sound.type, "boolean");
  assert.equal(schema.$defs.edge.properties.sound.type, "boolean");
});

test("the interactive page offers a sound switch only when the document has sound", () => {
  const spec = { ...base, motion: "build", nodes: [{ id: "a", label: "A" }, { id: "b", label: "B", x: 300 }], edges: [{ from: "a", to: "b" }] };
  const silent = renderInteractive(spec);
  assert.doesNotMatch(silent, /data-act="sound"/);
  assert.doesNotMatch(silent, /window.GSSound=/);
  assert.equal(interactiveData(spec).sound, null);
  const page = renderInteractive({ ...spec, sound: true, lang: "es" });
  assert.match(page, /data-act="sound" aria-label="Sonido desactivado"/);
  assert.match(page, /window\.GSSound=\(function soundEngine\(\)/);
  assert.ok(interactiveData({ ...spec, sound: true }).sound.cues.length > 0);
});

/** A stand-in Web Audio context that records what the engine builds. */
function fakeAudio() {
  const log = { started: 0, nodes: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = (extra = {}) => {
    log.nodes += 1;
    return { connect() {}, disconnect() {}, gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param(), ...extra };
  };
  class Context {
    constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = "running"; this.destination = node(); }
    createGain() { return node(); }
    createBiquadFilter() { return node({ type: "" }); }
    createDynamicsCompressor() { return node(); }
    createOscillator() { return node({ type: "", start() { log.started += 1; }, stop() {} }); }
    createBufferSource() { return node({ buffer: null, loop: false, start() { log.started += 1; }, stop() {} }); }
    createBuffer(channels, length) { const data = new Float32Array(length); return { getChannelData: () => data }; }
    resume() { return Promise.resolve(); }
  }
  return { Context, log };
}

test("the engine plays every kind of sound and stays self-contained", () => {
  const source = soundEngine.toString();
  assert.doesNotMatch(source, /\bimport\b|<\/script/i);
  const { Context, log } = fakeAudio();
  globalThis.window = { AudioContext: Context };
  try {
    const engine = soundEngine();
    assert.equal(engine.available, true);
    assert.deepEqual([...engine.kinds].sort(), [...soundKindIds].sort(), "a voice for every kind");
    const cues = soundKindIds.map((k, index) => ({ k, t: index * 0.05, d: 0.5, ...(k === "tick" ? { n: 4 } : {}) }));
    const playing = engine.play({ cues }, { volume: 0.5 });
    assert.ok(log.started >= cues.length + 3, `sources started: ${log.started}`);
    playing.stop();
    const before = log.started;
    engine.play({ cues }, { volume: 0 });
    assert.equal(log.started, before, "volume 0 plays nothing");
  } finally {
    delete globalThis.window;
  }
});

test("twenty sound styles, each with a voice for every kind", () => {
  assert.deepEqual(soundStyleIds, ["technical", "serious", "corporate", "cheerful", "minimal", "calm", "cinematic", "elegant", "retro", "futuristic", "interface", "glass", "wood", "water", "industrial", "typewriter", "alert", "space", "cartoon", "lofi"]);
  for (const style of soundStyles) assert.ok(style.meaning && style.usage && typeof style.typing === "boolean", style.id);
  assert.deepEqual(soundStyles.filter((style) => !style.typing).map((style) => style.id), ["minimal", "calm", "cinematic", "elegant", "water", "space", "cartoon", "lofi"], "some styles do not type");
  const nodes = [{ id: "a", label: "A", animate: "reveal" }];
  assert.equal(soundTimeline({ ...base, nodes, sound: true }).style, "technical");
  assert.equal(soundTimeline({ ...base, nodes, sound: { style: "serious" } }).style, "serious");
  assert.equal(soundTimeline({ ...base, nodes, sound: { style: "nope" } }).style, "technical", "an unknown style falls back");
  const page = renderInteractive({ ...base, nodes, sound: { style: "corporate" } });
  assert.match(page, /"style":"corporate"/, "the interactive page carries the style");
  // The sample plays every kind once, in order, without overlapping.
  const sample = soundSample("cheerful", 0.5);
  assert.deepEqual(sample.cues.map((cue) => cue.k), soundKindIds);
  assert.equal(sample.style, "cheerful");
  assert.equal(sample.volume, 0.5);
  for (let i = 1; i < sample.cues.length; i += 1) {
    const before = sample.cues[i - 1];
    assert.ok(sample.cues[i].t >= before.t + (before.d || 0), `${before.k} ends before ${sample.cues[i].k}`);
  }
  assert.equal(soundSample("nope").style, "technical");

  const { Context, log } = fakeAudio();
  globalThis.window = { AudioContext: Context };
  try {
    const engine = soundEngine();
    assert.deepEqual(engine.styles, soundStyleIds, "the engine plays the same styles");
    for (const style of soundStyleIds) {
      assert.deepEqual([...engine.voices(style)].sort(), [...soundKindIds].sort(), `${style}: a voice for every kind`);
      // Every kind within the first second (the engine schedules 1.5 s ahead).
      const quick = { style, cues: soundKindIds.map((k, index) => ({ k, t: index * 0.05, d: 0.4 })) };
      const before = log.started;
      engine.play(quick, { volume: 0.5 }).stop();
      assert.ok(log.started - before >= soundKindIds.length, `${style}: every cue sounds (${log.started - before})`);
      // The style option wins over the timeline's own.
      const other = log.started;
      engine.play({ ...quick, style: "technical" }, { style, volume: 0.5 }).stop();
      assert.ok(log.started - other >= soundKindIds.length);
    }
  } finally {
    delete globalThis.window;
  }
});

test("styles without typing leave letters and terminal lines silent, and typing can be set either way", () => {
  const text = { id: "t", type: "text", label: "Hola mundo", textMotion: { by: "letter", effect: "type", step: 0.05 }, x: 20, y: 20, width: 600, height: 60 };
  const nodes = [text, { id: "a", label: "A", x: 20, y: 200, animate: "reveal", delay: 1 }];
  const ticks = (sound) => soundTimeline({ ...base, nodes, sound }).cues.filter((cue) => cue.k === "tick").length;
  assert.ok(ticks({ style: "corporate" }) > 0, "corporate types");
  for (const style of soundStyleIds) {
    assert.equal(ticks({ style }) > 0, styleTypes(style), style);
    assert.ok(ticks({ style, typing: true }) > 0, `${style} with typing`);
    assert.equal(ticks({ style, typing: false }), 0, `${style} without typing`);
    // The other sounds stay.
    assert.ok(soundTimeline({ ...base, nodes, sound: { style, typing: false } }).cues.some((cue) => cue.k === "pop"), style);
  }
  assert.equal(soundTimeline({ ...base, nodes, sound: { style: "calm" } }).typing, false);
  assert.ok(!soundSample("calm").cues.some((cue) => cue.k === "tick"), "the sample of a style without typing has no ticks");
  assert.ok(soundSample("calm", 0.7, true).cues.some((cue) => cue.k === "tick"));
  // Terminal lines too.
  const terminal = JSON.parse(fs.readFileSync("examples/terminal-windows.json", "utf8"));
  assert.ok(soundTimeline({ ...terminal, sound: true }).cues.some((cue) => cue.k === "tick"));
  assert.ok(!soundTimeline({ ...terminal, sound: { style: "cinematic" } }).cues.some((cue) => cue.k === "tick"));
});
