// Background music: the track list, the document's choice, its validation,
// the interactive page and the engine (with a stand-in Web Audio context).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DEFAULT_MUSIC_VOLUME, musicIds, musicOptions, musicSettings, musicTracks } from "../src/generator/music.js";
import { musicEngine } from "../src/interactive/music.js";
import { renderInteractive, interactiveData } from "../src/generator/interactive.js";
import { validateSpec } from "../src/generator/validate.js";
import { documentKeys, pageSpec } from "../src/generator/pages.js";

const base = { title: "Music", width: 600, height: 300, nodes: [{ id: "a", label: "A" }] };

test("eighteen tracks: the first nine and corporate, inspiring, ambient, lo-fi, jazz, hip-hop, tropical, epic and suspense", () => {
  assert.deepEqual(musicIds, ["slow", "retro", "cheerful", "sad", "tutorial", "news", "piano", "electronic", "techno", "corporate", "inspiring", "ambient", "lofi", "jazz", "hiphop", "tropical", "epic", "suspense"]);
  for (const track of musicTracks) {
    assert.ok(track.meaning && track.usage, track.id);
    assert.ok(track.bpm >= 40 && track.bpm <= 180, track.id);
  }
});

test("music is off by default; a track name or an object turns it on", () => {
  assert.equal(musicOptions(base), null);
  assert.deepEqual(musicOptions({ ...base, music: "piano" }), { track: "piano", volume: DEFAULT_MUSIC_VOLUME });
  assert.deepEqual(musicOptions({ ...base, music: { track: "techno", volume: 0.6 } }), { track: "techno", volume: 0.6 });
  assert.equal(musicOptions({ ...base, music: { track: "techno", enabled: false } }), null);
  assert.deepEqual(musicSettings({ ...base, music: { track: "techno", enabled: false } }), { track: "techno", volume: DEFAULT_MUSIC_VOLUME });
  assert.equal(musicOptions({ ...base, music: "opera" }), null);
  assert.equal(musicOptions({ ...base, music: { track: "sad", volume: 3 } }).volume, 1);
});

test("the music setting validates, belongs to the document and is in the schema", () => {
  assert.equal(validateSpec({ ...base, music: "news" }).ok, true);
  assert.equal(validateSpec({ ...base, music: { track: "news", volume: 0.3, enabled: true } }).ok, true);
  for (const bad of ["opera", 3, { track: "opera" }, { track: "news", volume: 2 }, { track: "news", loud: true }]) {
    const result = validateSpec({ ...base, music: bad });
    assert.equal(result.ok, false, JSON.stringify(bad));
    assert.ok(result.errors.some((error) => error.startsWith("music")), JSON.stringify(result.errors));
  }
  assert.ok(documentKeys.includes("music"));
  const doc = { title: "Deck", music: "piano", pages: [{ nodes: [{ id: "a", label: "A" }] }, { nodes: [{ id: "b", label: "B" }] }] };
  assert.equal(pageSpec(doc, 1).music, "piano", "every sheet hears the document's music");
  const schema = JSON.parse(fs.readFileSync(new URL("../schema/diagram.schema.json", import.meta.url), "utf8"));
  assert.equal(schema.properties.music.$ref, "#/$defs/music");
  assert.deepEqual(schema.$defs.music.oneOf[0].enum, musicIds);
});

test("the interactive page carries the music engine and a sound switch only with music or sound", () => {
  const silent = renderInteractive(base);
  assert.doesNotMatch(silent, /window\.GSMusic=/);
  assert.doesNotMatch(silent, /data-act="sound"/);
  const page = renderInteractive({ ...base, music: "cheerful", lang: "es" });
  assert.match(page, /window\.GSMusic=\(function musicEngine\(\)/);
  assert.match(page, /data-act="sound"/);
  assert.match(page, /la música de fondo/);
  assert.doesNotMatch(page, /window\.GSSound=/, "no motion sounds without sound on");
  assert.deepEqual(interactiveData({ ...base, music: "cheerful" }).music, { track: "cheerful", volume: DEFAULT_MUSIC_VOLUME });
});

/** A stand-in Web Audio context that records what the engine builds. */
function fakeAudio() {
  const log = { started: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = (extra = {}) => ({ connect() {}, disconnect() {}, gain: param(), frequency: param(), detune: param(), Q: param(), threshold: param(), ratio: param(), ...extra });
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

test("the engine plays every track and stays self-contained", () => {
  const source = musicEngine.toString();
  assert.doesNotMatch(source, /\bimport\b|<\/script|fetch\(|new Audio\(/i);
  const { Context, log } = fakeAudio();
  globalThis.window = { AudioContext: Context };
  try {
    const engine = musicEngine();
    assert.equal(engine.available, true);
    assert.deepEqual(engine.tracks, musicIds, "the engine and the list name the same tracks");
    for (const track of musicTracks) assert.equal(engine.tempo(track.id), track.bpm, track.id);
    for (const id of musicIds) {
      const before = log.started;
      // Offline-style: everything scheduled at once for a fixed length.
      engine.play(id, { context: new Context(), length: 8, ahead: Infinity }).stop();
      assert.ok(log.started - before > 20, `${id} plays notes (${log.started - before})`);
    }
    const before = log.started;
    engine.play("piano", { volume: 0 });
    engine.play("opera");
    assert.equal(log.started, before, "volume 0 or an unknown track plays nothing");
  } finally {
    delete globalThis.window;
  }
});

test("a track plays the same notes every time (a fixed seed, no Math.random)", () => {
  assert.doesNotMatch(musicEngine.toString(), /Math\.random/);
});
