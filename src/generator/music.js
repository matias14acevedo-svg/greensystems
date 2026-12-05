// Background music: the list of tracks and the document's choice. The music
// itself is composed in code with Web Audio (src/interactive/music.js): no
// audio files, no recordings, nothing to license. Off by default.
//
// A document can also name a track the user added from their own audio file,
// "file:Name". The file stays in the editor's browser; only the editor's
// exports carry its sound (see isFileTrack).
import { clamp, toNumber } from "../svg/utils.js";

/** The tracks, in the order the editor lists them. `bpm` is the tempo. */
export const musicTracks = [
  { id: "slow", bpm: 66, meaning: "Slow and calm: warm pads, a soft bass and a few bells", usage: "Guides, wellbeing, long presentations, reflective messages." },
  { id: "retro", bpm: 140, meaning: "8-bit: square-wave arpeggios and a chiptune melody, like an old console", usage: "Games, nostalgia, playful technical posts." },
  { id: "cheerful", bpm: 118, meaning: "Cheerful: bouncy bass, offbeat plucks, claps and a glockenspiel", usage: "Celebrations, launches, good news, social posts." },
  { id: "sad", bpm: 68, meaning: "Sad: slow minor piano arpeggios over a quiet string pad", usage: "Farewells, remembrance, sensitive announcements." },
  { id: "tutorial", bpm: 96, meaning: "Tutorial: light electric piano and a soft beat that stays in the background", usage: "How-tos, onboarding, step-by-step guides, product demos." },
  { id: "news", bpm: 112, meaning: "News: urgent pulsing strings, timpani hits and brass stabs", usage: "Announcements, bulletins, incidents and updates." },
  { id: "piano", bpm: 80, meaning: "Piano: a solo piano with a broken-chord accompaniment and a simple melody", usage: "Institutional messages, stories, emotional moments." },
  { id: "electronic", bpm: 112, meaning: "Electronic: a pumping synth pad, an arpeggio and a steady beat", usage: "Technology, innovation, data, product videos." },
  { id: "techno", bpm: 128, meaning: "Techno: four-on-the-floor kick, open hats and a squelchy synth line", usage: "Energetic reels, events, countdowns, fast montages." },
  { id: "corporate", bpm: 104, meaning: "Corporate: an upbeat piano riff, a warm pad, claps and a light shaker", usage: "Company presentations, results, onboarding, institutional videos." },
  { id: "inspiring", bpm: 110, meaning: "Inspiring: a piano arpeggio joined by strings and a beat that build over eight bars", usage: "Achievements, vision, campaigns, thank-you videos." },
  { id: "ambient", bpm: 60, meaning: "Ambient: slow evolving pads and long-ringing bells, no beat", usage: "Waiting screens, wellbeing, backgrounds, long presentations." },
  { id: "lofi", bpm: 82, meaning: "Lo-fi: a dusty swung beat, jazzy seventh chords and vinyl crackle", usage: "Study, relaxed explainers, informal videos." },
  { id: "jazz", bpm: 120, meaning: "Jazz: a swing ride, a walking bass and soft piano chords", usage: "Events, culture, cafés, relaxed institutional videos." },
  { id: "hiphop", bpm: 90, meaning: "Hip-hop: a boom-bap beat, a deep bass and a moody keys loop", usage: "Youth, urban and energetic social posts." },
  { id: "tropical", bpm: 96, meaning: "Tropical: a dembow beat, marimba chords and a bright synth hook", usage: "Summer, parties, celebrations, Latin social posts." },
  { id: "epic", bpm: 90, meaning: "Epic: a string ostinato, big drums, a brass-like swell and cymbal risers", usage: "Openings, big announcements, trailers, milestones." },
  { id: "suspense", bpm: 90, meaning: "Suspense: a low drone, a ticking clock, a heartbeat and tense high notes", usage: "Security alerts, phishing warnings, mysteries, countdowns." },
];
export const musicIds = musicTracks.map((track) => track.id);
export const DEFAULT_MUSIC_VOLUME = 0.4;

/** "file:Name": a track from the user's own audio file. Letters, digits, spaces, dots, dashes, underscores. */
export const FILE_TRACK_PATTERN = "^file:[A-Za-z0-9 ._-]{1,64}$";
const fileTrack = new RegExp(FILE_TRACK_PATTERN);
export const isFileTrack = (track) => typeof track === "string" && fileTrack.test(track);
/** The name in "file:Name", or null. */
export const fileTrackName = (track) => (isFileTrack(track) ? track.slice(5) : null);
/**
 * A recorded song is louder than the tracks made in code: at the same volume
 * setting it plays at half the level, so 0.4 sits as far under the motion
 * sounds as a built-in track does.
 */
export const FILE_MUSIC_GAIN = 0.5;
/** A data URI of an audio file, as the editor embeds it. */
export const isAudioDataUri = (value) => typeof value === "string" && /^data:audio\/[\w.+-]+;base64,[A-Za-z0-9+/]+=*$/.test(value);

/**
 * The document's background music as `{ track, volume }`, or null when it has
 * none. `"music": "piano"` or `"music": { "track": "piano", "volume": 0.4 }`
 * turns it on; `"enabled": false` keeps the choice but mutes it.
 */
export function musicOptions(spec) {
  const settings = musicSettings(spec);
  const value = spec && spec.music;
  if (!settings || (value && typeof value === "object" && value.enabled === false)) return null;
  return settings;
}

/** The document's track and volume, whether its music is on or off; null without a track. */
export function musicSettings(spec) {
  const value = spec && spec.music;
  const object = value && typeof value === "object" && !Array.isArray(value) ? value : { track: value };
  if (!musicIds.includes(object.track) && !isFileTrack(object.track)) return null;
  return { track: object.track, volume: clamp(toNumber(object.volume, DEFAULT_MUSIC_VOLUME), 0, 1) };
}
