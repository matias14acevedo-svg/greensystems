// Synthesized motion sounds for the browser (Web Audio): no audio files.
//
// `soundEngine()` is serialised with `toString()` into the interactive export,
// so like runtime.js it must stay self-contained: no imports and no references
// to module scope. The editor imports it as a module. It plays the timelines
// that `soundTimeline()` (src/generator/sound.js) builds.

export function soundEngine() {
  const Context = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  let shared = null;

  /** The page's audio context, made on first use (browsers allow it after a click). */
  function context() {
    if (!Context) return null;
    if (!shared) shared = new Context();
    if (shared.state === "suspended") shared.resume().catch(() => {});
    return shared;
  }

  function noiseOf(ctx) {
    if (ctx.__dtNoise) return ctx.__dtNoise;
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // A fixed seed: the same noise on every play and in every export.
    let seed = 7;
    for (let i = 0; i < data.length; i += 1) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    ctx.__dtNoise = buffer;
    return buffer;
  }

  // Small building blocks: a gain envelope, an oscillator, a noise source.
  function envelope(ctx, out, when, peak, attack, release) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + attack + release);
    gain.connect(out);
    return gain;
  }
  function tone(ctx, out, type, when, length, from, to) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, when);
    if (to && to !== from) osc.frequency.exponentialRampToValueAtTime(to, when + length);
    osc.connect(out);
    osc.start(when);
    osc.stop(when + length + 0.05);
    return osc;
  }
  function noise(ctx, out, when, length, offset = 0) {
    const source = ctx.createBufferSource();
    source.buffer = noiseOf(ctx);
    source.loop = true;
    source.connect(out);
    source.start(when, offset % 0.9);
    source.stop(when + length + 0.05);
    return source;
  }
  function filter(ctx, out, type, frequency, q = 0.8) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(out);
    return node;
  }
  // A little variation from the cue's time, the same on every play.
  const vary = (cue, spread) => 1 + (((Math.sin(cue.t * 91.7 + (cue.i || 0) * 12.3) + 1) / 2) - 0.5) * spread;

  // Technical (the default): crisp clicks, electronic tones and noise.
  const technical = {
    pop(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.32 * level, 0.004, 0.14);
      tone(ctx, gain, "sine", when, 0.16, 520 * vary(cue, 0.15), 240);
    },
    tick(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.22 * level, 0.001, 0.028);
      noise(ctx, filter(ctx, gain, "bandpass", 3600 * vary(cue, 0.4), 2.5), when, 0.04, cue.t * 13);
      const click = envelope(ctx, out, when, 0.05 * level, 0.001, 0.015);
      tone(ctx, click, "square", when, 0.02, 1900 * vary(cue, 0.3));
    },
    soft(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.12 * level, 0.006, 0.09);
      tone(ctx, gain, "sine", when, 0.1, 980 * vary(cue, 0.2), 860);
    },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.2 * level, when + length * 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      const band = filter(ctx, gain, "bandpass", 300, 0.9);
      band.frequency.setValueAtTime(300, when);
      band.frequency.exponentialRampToValueAtTime(2600, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.45 * level, 0.006, 0.24);
      tone(ctx, gain, "sine", when, 0.26, 110, 52);
      const body = envelope(ctx, out, when, 0.06 * level, 0.004, 0.12);
      tone(ctx, body, "triangle", when, 0.14, 220, 160);
    },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.6, Math.max(0.2, cue.d || 0.6));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.08 * level, when + Math.min(0.08, length / 3));
      gain.gain.setValueAtTime(0.08 * level, when + length * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      tone(ctx, filter(ctx, gain, "lowpass", 2400, 0.7), "triangle", when, length, 280, 1150);
    },
    zip(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.06 * level, 0.004, 0.13);
      tone(ctx, filter(ctx, gain, "lowpass", 2200, 1), "square", when, 0.14, 620, 1900);
    },
    hum(ctx, out, when, cue, level) {
      const length = 0.55;
      const gain = envelope(ctx, out, when, 0.07 * level, 0.03, length);
      const trem = ctx.createGain();
      trem.gain.value = 0.7;
      trem.connect(gain);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 26;
      depth.gain.value = 0.3;
      lfo.connect(depth);
      depth.connect(trem.gain);
      lfo.start(when);
      lfo.stop(when + length + 0.1);
      const low = filter(ctx, trem, "lowpass", 900, 1.2);
      tone(ctx, low, "sawtooth", when, length + 0.05, 98);
      tone(ctx, low, "sawtooth", when, length + 0.05, 196.5);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.07 * level, when + 0.06);
      gain.gain.setValueAtTime(0.07 * level, when + length - 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      // The pen's strokes: a slow wobble on the scratch.
      const strokes = ctx.createGain();
      strokes.gain.value = 0.6;
      strokes.connect(gain);
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 7.5;
      depth.gain.value = 0.4;
      lfo.connect(depth);
      depth.connect(strokes.gain);
      lfo.start(when);
      lfo.stop(when + length + 0.1);
      noise(ctx, filter(ctx, strokes, "bandpass", 2600, 1.6), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      const gain = envelope(ctx, out, when, 0.1 * level, 0.003, 0.32);
      tone(ctx, gain, "sine", when, 0.34, 1320);
      tone(ctx, gain, "sine", when + 0.05, 0.3, 1980);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.11]) {
        const gain = envelope(ctx, out, when + offset, 0.05 * level, 0.003, 0.05);
        tone(ctx, filter(ctx, gain, "lowpass", 4000, 0.7), "square", when + offset, 0.06, 1760);
      }
    },
    whirr(ctx, out, when, cue, level) {
      const length = 0.7;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.08 * level, when + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      gain.connect(out);
      const low = filter(ctx, gain, "lowpass", 400, 2);
      low.frequency.setValueAtTime(400, when);
      low.frequency.exponentialRampToValueAtTime(1400, when + length);
      tone(ctx, low, "sawtooth", when, length, 60, 150);
    },
  };

  // ── Styles: the same moments, another character ─────────────────────────
  // Pitched sounds use notes (Hz): C4 261.63 … C7 2093.
  const NOTE = { G3: 196, C4: 261.63, E4: 329.63, G4: 392, C5: 523.25, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.51, G6: 1567.98, C7: 2093 };
  const PENTATONIC = [0, 2, 4, 7, 9];
  /** Note `step` of the major pentatonic from `base`, climbing two octaves and starting again. */
  const climb = (base, step) => base * 2 ** ((PENTATONIC[step % 5] + 12 * (Math.floor(step / 5) % 2)) / 12);
  /** A struck bar: a fundamental and a quick bright partial (marimba, glockenspiel). */
  function bar(ctx, out, when, freq, peak, length = 0.3, partial = 3.9) {
    const gain = envelope(ctx, out, when, peak, 0.003, length);
    tone(ctx, gain, "sine", when, length, freq);
    const shine = envelope(ctx, out, when, peak * 0.35, 0.002, length * 0.3);
    tone(ctx, shine, "sine", when, length * 0.3, freq * partial);
  }
  /** A pitch that wobbles (\`rate\` Hz, \`depth\` Hz) while it glides. */
  function wobble(ctx, out, type, when, length, from, to, rate, depth) {
    const osc = tone(ctx, out, type, when, length, from, to);
    const lfo = ctx.createOscillator();
    const amount = ctx.createGain();
    lfo.frequency.value = rate;
    amount.gain.value = depth;
    lfo.connect(amount);
    amount.connect(osc.frequency);
    lfo.start(when);
    lfo.stop(when + length + 0.05);
    return osc;
  }
  function swell(ctx, out, when, length, peak, attack = 0.4) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + length * attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    gain.connect(out);
    return gain;
  }

  // Serious: low, muted and restrained.
  const serious = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.3 * level, 0.006, 0.2), "sine", when, 0.22, 200, 105);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.002, 0.05), "lowpass", 420, 0.7), when, 0.07, cue.t * 3);
    },
    tick(ctx, out, when, cue, level) {
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.13 * level, 0.001, 0.022), "bandpass", 1300 * vary(cue, 0.2), 1.4), when, 0.035, cue.t * 11);
    },
    soft(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.07 * level, 0.01, 0.12), "sine", when, 0.14, 440, 400);
    },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(1, Math.max(0.3, cue.d || 0.6));
      const band = filter(ctx, swell(ctx, out, when, length, 0.14 * level), "bandpass", 180, 0.8);
      band.frequency.setValueAtTime(180, when);
      band.frequency.exponentialRampToValueAtTime(900, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.5 * level, 0.01, 0.34), "sine", when, 0.36, 82, 42);
    },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.8, Math.max(0.25, cue.d || 0.6));
      tone(ctx, filter(ctx, swell(ctx, out, when, length, 0.07 * level, 0.25), "lowpass", 900, 0.7), "triangle", when, length, 110, 260);
    },
    zip(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.01, 0.16), "sine", when, 0.18, 220, 440);
    },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.08, 0.7), "lowpass", 400, 1);
      tone(ctx, low, "sawtooth", when, 0.8, 55);
      tone(ctx, low, "sawtooth", when, 0.8, 110.4);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level, 0.1), "bandpass", 900, 1.2), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.G4, 0.09 * level, 0.7, 2.76);
    },
    beep(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.008, 0.12), "sine", when, 0.14, 660);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.8, 0.07 * level, 0.35), "lowpass", 300, 1.5);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(700, when + 0.8);
      tone(ctx, low, "sawtooth", when, 0.8, 40, 90);
    },
  };

  // Corporate: clean and rounded, like a marimba in a quiet office.
  const corporate = {
    pop(ctx, out, when, cue, level) { bar(ctx, out, when, NOTE.C5, 0.22 * level, 0.28); },
    tick(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.001, 0.018), "sine", when, 0.03, 1800 * vary(cue, 0.1));
    },
    soft(ctx, out, when, cue, level) { bar(ctx, out, when, NOTE.G5, 0.08 * level, 0.2); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.8, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.1 * level), "bandpass", 400, 0.7);
      band.frequency.setValueAtTime(400, when);
      band.frequency.exponentialRampToValueAtTime(1600, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { bar(ctx, out, when, NOTE.G3, 0.3 * level, 0.36, 4); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.6, Math.max(0.25, cue.d || 0.6));
      tone(ctx, filter(ctx, swell(ctx, out, when, length, 0.045 * level, 0.3), "lowpass", 1500, 0.7), "sine", when, length, NOTE.G4, NOTE.G5);
      bar(ctx, out, when + length, NOTE.G5, 0.08 * level, 0.25);
    },
    zip(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.006, 0.12), "sine", when, 0.14, NOTE.C5, NOTE.C6);
    },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.05 * level, 0.1, 0.6);
      tone(ctx, pad, "sine", when, 0.75, 220);
      tone(ctx, pad, "sine", when, 0.75, 330);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.035 * level, 0.1), "bandpass", 2000, 1), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.C6, 0.08 * level, 0.5, 2.76);
      bar(ctx, out, when + 0.07, NOTE.E6, 0.07 * level, 0.5, 2.76);
    },
    beep(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.C6, 0.06 * level, 0.12);
      bar(ctx, out, when + 0.13, NOTE.C6, 0.05 * level, 0.12);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.7, 0.05 * level, 0.4), "lowpass", 300, 0.8);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(1000, when + 0.7);
      noise(ctx, low, when, 0.7, cue.t * 9);
    },
  };

  // Cheerful: bright and playful, on the notes of a major pentatonic scale.
  const cheerful = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.24 * level, 0.003, 0.09), "sine", when, 0.1, 300, 1000);
      tone(ctx, envelope(ctx, out, when + 0.05, 0.08 * level, 0.002, 0.06), "sine", when + 0.05, 0.07, 1250);
    },
    tick(ctx, out, when, cue, level, step) {
      tone(ctx, envelope(ctx, out, when, 0.09 * level, 0.002, 0.07), "triangle", when, 0.08, climb(NOTE.C5, step));
    },
    soft(ctx, out, when, cue, level, step) { bar(ctx, out, when, climb(NOTE.C6, step), 0.08 * level, 0.18, 2.76); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.12 * level), "bandpass", 800, 1);
      band.frequency.setValueAtTime(800, when);
      band.frequency.exponentialRampToValueAtTime(4000, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
      [NOTE.E6, NOTE.G6, NOTE.C7].forEach((freq, index) => bar(ctx, out, when + (length * (index + 1)) / 4, freq, 0.035 * level, 0.15, 2));
    },
    pulse(ctx, out, when, cue, level) {
      wobble(ctx, envelope(ctx, out, when, 0.28 * level, 0.004, 0.3), "sine", when, 0.32, 240, 120, 18, 28);
    },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.24, cue.d || 0.6));
      [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((freq, index) => {
        const at = when + (length * index) / 4;
        tone(ctx, envelope(ctx, out, at, 0.07 * level, 0.003, 0.12), "triangle", at, 0.14, freq);
      });
    },
    zip(ctx, out, when, cue, level) {
      wobble(ctx, envelope(ctx, out, when, 0.07 * level, 0.01, 0.2), "sine", when, 0.22, 600, 1800, 9, 40);
    },
    hum(ctx, out, when, cue, level) {
      const chord = envelope(ctx, out, when, 0.05 * level, 0.03, 0.5);
      for (const freq of [NOTE.C4, NOTE.E4, NOTE.G4]) tone(ctx, chord, "triangle", when, 0.55, freq);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.04 * level, 0.1), "bandpass", 3500, 1.4), when, length, cue.t * 5);
      for (let i = 0; i < Math.floor(length / 0.35); i += 1) bar(ctx, out, when + 0.2 + i * 0.35, climb(NOTE.C6, i), 0.03 * level, 0.1, 2);
    },
    spark(ctx, out, when, cue, level) {
      [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7].forEach((freq, index) => bar(ctx, out, when + index * 0.07, freq, 0.06 * level, 0.4, 2.76));
    },
    beep(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.003, 0.07), "sine", when, 0.08, NOTE.A5);
      tone(ctx, envelope(ctx, out, when + 0.1, 0.06 * level, 0.003, 0.07), "sine", when + 0.1, 0.08, NOTE.E6);
    },
    whirr(ctx, out, when, cue, level) {
      wobble(ctx, swell(ctx, out, when, 0.6, 0.06 * level), "triangle", when, 0.6, 200, 600, 12, 25);
    },
  };

  /** A bell: a fundamental with an octave and a twelfth that fade first (elegant, calm). */
  function chime(ctx, out, when, freq, peak, length = 0.6) {
    tone(ctx, envelope(ctx, out, when, peak, 0.004, length), "sine", when, length, freq);
    tone(ctx, envelope(ctx, out, when, peak * 0.3, 0.003, length * 0.5), "sine", when, length * 0.5, freq * 2);
    tone(ctx, envelope(ctx, out, when, peak * 0.12, 0.002, length * 0.25), "sine", when, length * 0.25, freq * 3);
  }
  /** A square-wave blip through a gentle low-pass, so 8-bit tones are not harsh. */
  function chip(ctx, out, when, length, from, to, peak) {
    return tone(ctx, filter(ctx, envelope(ctx, out, when, peak, 0.002, length), "lowpass", 3200, 0.5), "square", when, length + 0.02, from, to);
  }
  /** Notes spread over `length`, one after another (arpeggios). */
  const spread = (when, length, notes, each) => notes.forEach((freq, index) => each(when + (length * index) / notes.length, freq, index));

  // Minimal: barely there; short, quiet sine taps. No typing by default.
  const minimal = {
    pop(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.12 * level, 0.003, 0.08), "sine", when, 0.1, 880 * vary(cue, 0.08), 660); },
    tick(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.025 * level, 0.001, 0.012), "sine", when, 0.02, 2400 * vary(cue, 0.1)); },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.004, 0.06), "sine", when, 0.08, 1200); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.7, Math.max(0.2, cue.d || 0.4));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level), "highpass", 1800, 0.5), when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.18 * level, 0.004, 0.14), "sine", when, 0.16, 140, 90); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.2, cue.d || 0.5));
      tone(ctx, swell(ctx, out, when, length, 0.03 * level, 0.3), "sine", when, length, 600, 900);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.04 * level, 0.003, 0.06), "sine", when, 0.08, 900, 1300); },
    hum(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.06, 0.4), "sine", when, 0.5, 220); },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.02 * level, 0.1), "bandpass", 3000, 1), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.003, 0.25), "sine", when, 0.28, 1760); },
    beep(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.035 * level, 0.002, 0.05), "sine", when, 0.06, 1320); },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.6, 0.03 * level), "lowpass", 500, 0.7);
      low.frequency.setValueAtTime(500, when);
      low.frequency.exponentialRampToValueAtTime(900, when + 0.6);
      noise(ctx, low, when, 0.6, cue.t * 9);
    },
  };

  // Calm: slow, airy and warm, on a major seventh chord. No typing by default.
  const calm = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.1 * level, 0.03, 0.5), "sine", when, 0.55, NOTE.C5);
      tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.05, 0.45), "sine", when, 0.5, NOTE.G5);
    },
    tick(ctx, out, when, cue, level, step) { tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.006, 0.12), "sine", when, 0.14, climb(NOTE.C5, step)); },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.04, 0.4), "sine", when, 0.45, NOTE.E5); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.4, cue.d || 0.8));
      const low = filter(ctx, swell(ctx, out, when, length, 0.08 * level, 0.5), "lowpass", 600, 0.5);
      low.frequency.setValueAtTime(600, when);
      low.frequency.exponentialRampToValueAtTime(1500, when + length * 0.6);
      noise(ctx, low, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.18 * level, 0.05, 0.6), "sine", when, 0.65, NOTE.C4); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(2, Math.max(0.3, cue.d || 0.8));
      const pad = swell(ctx, out, when, length, 0.04 * level, 0.5);
      tone(ctx, pad, "sine", when, length, NOTE.E4, NOTE.E5);
      tone(ctx, pad, "triangle", when, length, NOTE.C4 * 1.5, NOTE.G4 * 1.5);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.04 * level, 0.02, 0.3), "sine", when, 0.34, NOTE.A5); },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.03 * level, 0.2, 1);
      for (const freq of [NOTE.C4, NOTE.E4, NOTE.G4, 493.88]) tone(ctx, pad, "sine", when, 1.2, freq);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.4, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.025 * level, 0.2), "bandpass", 1200, 0.5), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) { chime(ctx, out, when, NOTE.E6, 0.05 * level, 1); },
    beep(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.035 * level, 0.02, 0.2), "sine", when, 0.24, NOTE.G5);
      tone(ctx, envelope(ctx, out, when + 0.16, 0.035 * level, 0.02, 0.2), "sine", when + 0.16, 0.24, NOTE.C6);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 1, 0.04 * level, 0.5), "lowpass", 300, 0.6);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(700, when + 1);
      noise(ctx, low, when, 1, cue.t * 9);
    },
  };

  // Cinematic: impacts, risers and low booms, like a trailer. No typing by default.
  const cinematic = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.5 * level, 0.004, 0.4), "sine", when, 0.42, 90, 40);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.15 * level, 0.002, 0.12), "lowpass", 800, 0.7), when, 0.15, cue.t * 3);
    },
    tick(ctx, out, when, cue, level) { noise(ctx, filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.001, 0.02), "lowpass", 1800, 0.9), when, 0.03, cue.t * 11); },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.15 * level, 0.004, 0.25), "sine", when, 0.28, 180, 120); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.3, cue.d || 0.7));
      const band = filter(ctx, swell(ctx, out, when, length, 0.25 * level, 0.6), "bandpass", 150, 0.7);
      band.frequency.setValueAtTime(150, when);
      band.frequency.exponentialRampToValueAtTime(3000, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
      tone(ctx, swell(ctx, out, when, length, 0.12 * level, 0.6), "sine", when, length, 60, 45);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.6 * level, 0.006, 0.8), "sine", when, 0.85, 60, 30); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(2, Math.max(0.3, cue.d || 0.8));
      const low = filter(ctx, swell(ctx, out, when, length, 0.06 * level, 0.92), "lowpass", 200, 1);
      low.frequency.setValueAtTime(200, when);
      low.frequency.exponentialRampToValueAtTime(2000, when + length);
      tone(ctx, low, "sawtooth", when, length, 110, 440);
    },
    zip(ctx, out, when, cue, level) {
      noise(ctx, filter(ctx, swell(ctx, out, when, 0.3, 0.1 * level, 0.9), "highpass", 1500, 0.6), when, 0.3, cue.t * 13);
    },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.2, 1.2), "lowpass", 300, 1);
      tone(ctx, low, "sawtooth", when, 1.4, 55);
      tone(ctx, low, "sawtooth", when, 1.4, 82.5);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level, 0.3), "bandpass", 700, 1), when, length, cue.t * 5);
      tone(ctx, swell(ctx, out, when, length, 0.04 * level, 0.5), "sine", when, length, 73.4);
    },
    spark(ctx, out, when, cue, level) {
      bar(ctx, out, when, NOTE.G6, 0.04 * level, 1.2, 2);
      bar(ctx, out, when + 0.04, NOTE.C7, 0.04 * level, 1.2, 2);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.14]) tone(ctx, envelope(ctx, out, when + offset, 0.05 * level, 0.004, 0.1), "sine", when + offset, 0.12, 440);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 1, 0.09 * level, 0.6), "lowpass", 200, 1.5);
      low.frequency.setValueAtTime(200, when);
      low.frequency.exponentialRampToValueAtTime(900, when + 1);
      tone(ctx, low, "sawtooth", when, 1, 30, 120);
    },
  };

  // Elegant: bells and soft piano-like notes on a major seventh. No typing by default.
  const elegant = {
    pop(ctx, out, when, cue, level) { chime(ctx, out, when, NOTE.E5, 0.14 * level, 0.6); },
    tick(ctx, out, when, cue, level, step) { chime(ctx, out, when, climb(NOTE.C6, step), 0.025 * level, 0.08); },
    soft(ctx, out, when, cue, level) { chime(ctx, out, when, 987.77, 0.05 * level, 0.4); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.06 * level), "bandpass", 600, 0.8);
      band.frequency.setValueAtTime(600, when);
      band.frequency.exponentialRampToValueAtTime(2400, when + length * 0.7);
      noise(ctx, band, when, length, cue.t * 7);
      chime(ctx, out, when + length * 0.8, NOTE.G6, 0.025 * level, 0.5);
    },
    pulse(ctx, out, when, cue, level) { chime(ctx, out, when, NOTE.C4, 0.2 * level, 0.8); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.4, Math.max(0.24, cue.d || 0.6));
      spread(when, length, [NOTE.C5, NOTE.E5, NOTE.G5, 987.77], (at, freq) => chime(ctx, out, at, freq, 0.05 * level, 0.5));
    },
    zip(ctx, out, when, cue, level) {
      chime(ctx, out, when, NOTE.A5, 0.04 * level, 0.25);
      chime(ctx, out, when + 0.07, NOTE.E6, 0.04 * level, 0.3);
    },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.03 * level, 0.12, 0.9);
      for (const freq of [NOTE.C4, NOTE.G4, 493.88]) tone(ctx, pad, "sine", when, 1, freq);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.02 * level, 0.1), "bandpass", 2200, 0.7), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      chime(ctx, out, when, NOTE.E6, 0.04 * level, 1);
      chime(ctx, out, when + 0.09, NOTE.C7, 0.04 * level, 1.2);
    },
    beep(ctx, out, when, cue, level) {
      chime(ctx, out, when, NOTE.G6, 0.03 * level, 0.2);
      chime(ctx, out, when + 0.14, NOTE.G6, 0.025 * level, 0.2);
    },
    whirr(ctx, out, when, cue, level) { tone(ctx, swell(ctx, out, when, 0.8, 0.03 * level), "triangle", when, 0.8, 220, 440); },
  };

  // Retro: square-wave blips like an old 8-bit console, typing included.
  const retro = {
    pop(ctx, out, when, cue, level) { chip(ctx, out, when, 0.08, 440, 880, 0.06 * level); },
    tick(ctx, out, when, cue, level) { chip(ctx, out, when, 0.02, 1200 * vary(cue, 0.15), null, 0.035 * level); },
    soft(ctx, out, when, cue, level) { chip(ctx, out, when, 0.05, 660, null, 0.03 * level); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.8, Math.max(0.2, cue.d || 0.4));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.06 * level), "lowpass", 3000, 0.5), when, length, cue.t * 7);
      chip(ctx, out, when, length, 200, 800, 0.025 * level);
    },
    pulse(ctx, out, when, cue, level) { chip(ctx, out, when, 0.2, 110, 55, 0.08 * level); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.2, Math.max(0.2, cue.d || 0.5));
      spread(when, length, [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], (at, freq) => chip(ctx, out, at, 0.07, freq, null, 0.04 * level));
    },
    zip(ctx, out, when, cue, level) { chip(ctx, out, when, 0.1, 400, 1600, 0.04 * level); },
    hum(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, envelope(ctx, out, when, 0.035 * level, 0.02, 0.5), "lowpass", 1200, 0.5), "square", when, 0.55, 110, 110, 6, 3);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      for (let i = 0; i < Math.floor(length / 0.12); i += 1) chip(ctx, out, when + i * 0.12, 0.03, climb(NOTE.C5, i), null, 0.015 * level);
    },
    spark(ctx, out, when, cue, level) {
      chip(ctx, out, when, 0.07, NOTE.C6, null, 0.04 * level);
      chip(ctx, out, when + 0.07, 0.25, NOTE.G6, null, 0.04 * level);
    },
    beep(ctx, out, when, cue, level) {
      chip(ctx, out, when, 0.05, 880, null, 0.035 * level);
      chip(ctx, out, when + 0.1, 0.05, 880, null, 0.035 * level);
    },
    whirr(ctx, out, when, cue, level) {
      tone(ctx, filter(ctx, swell(ctx, out, when, 0.6, 0.05 * level), "lowpass", 800, 1), "square", when, 0.6, 80, 240);
    },
  };

  // Futuristic: chirps, laser glides and warbling drones, typing included.
  const futuristic = {
    pop(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.16 * level, 0.003, 0.12), "sine", when, 0.14, 1600 * vary(cue, 0.1), 400); },
    tick(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.04 * level, 0.001, 0.012), "sine", when, 0.02, 3000 * vary(cue, 0.3)); },
    soft(ctx, out, when, cue, level) { wobble(ctx, envelope(ctx, out, when, 0.05 * level, 0.006, 0.1), "sine", when, 0.12, 1500, 1800, 30, 60); },
    whoosh(ctx, out, when, cue, level) {
      const length = Math.min(0.9, Math.max(0.25, cue.d || 0.5));
      const band = filter(ctx, swell(ctx, out, when, length, 0.12 * level), "bandpass", 2000, 1.2);
      band.frequency.setValueAtTime(2000, when);
      band.frequency.exponentialRampToValueAtTime(500, when + length * 0.8);
      noise(ctx, band, when, length, cue.t * 7);
      tone(ctx, swell(ctx, out, when, length, 0.03 * level), "sine", when, length, 800, 200);
    },
    pulse(ctx, out, when, cue, level) { wobble(ctx, envelope(ctx, out, when, 0.3 * level, 0.005, 0.3), "sine", when, 0.32, 100, 60, 30, 20); },
    sweep(ctx, out, when, cue, level) {
      const length = Math.min(1.6, Math.max(0.2, cue.d || 0.6));
      tone(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level, 0.4), "lowpass", 2500, 2), "sawtooth", when, length, 200, 1600);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.002, 0.08), "sine", when, 0.1, 2000, 400); },
    hum(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, envelope(ctx, out, when, 0.07 * level, 0.05, 0.6), "lowpass", 700, 1.5), "sawtooth", when, 0.7, 70, 70, 6, 3);
    },
    trace(ctx, out, when, cue, level) {
      const length = Math.min(4, Math.max(0.3, cue.d || 1));
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.03 * level, 0.1), "bandpass", 4000, 3), when, length, cue.t * 5);
      wobble(ctx, swell(ctx, out, when, length, 0.015 * level, 0.1), "sine", when, length, 2400, 2400, 20, 300);
    },
    spark(ctx, out, when, cue, level) {
      wobble(ctx, envelope(ctx, out, when, 0.05 * level, 0.003, 0.3), "sine", when, 0.32, 2637, 2637, 12, 40);
      tone(ctx, envelope(ctx, out, when + 0.06, 0.04 * level, 0.003, 0.25), "sine", when + 0.06, 0.28, 3520);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.07, 0.14]) tone(ctx, envelope(ctx, out, when + offset, 0.04 * level, 0.002, 0.04), "sine", when + offset, 0.05, 2000);
    },
    whirr(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, swell(ctx, out, when, 0.8, 0.06 * level), "lowpass", 900, 1), "sawtooth", when, 0.8, 50, 200, 8, 10);
    },
  };

  // ── More building blocks for the styles below ──────────────────────────
  /** Inharmonic partials struck once (glass, metal): `[ratio, share of the peak, share of the length]`. */
  function struck(ctx, out, when, freq, peak, length, partials) {
    for (const [ratio, amp, share] of partials) {
      tone(ctx, envelope(ctx, out, when, peak * amp, 0.002, length * share), "sine", when, length * share + 0.02, freq * ratio);
    }
  }
  const GLASS = [[1, 1, 1], [2.32, 0.5, 0.6], [4.25, 0.25, 0.35], [6.63, 0.12, 0.2]];
  const METAL = [[1, 1, 1], [1.47, 0.6, 0.8], [2.09, 0.45, 0.6], [2.56, 0.3, 0.45], [3.9, 0.2, 0.3]];
  /** A water drop or a bubble: a sine whose pitch jumps up as it fades. */
  function drop(ctx, out, when, freq, peak, length = 0.12) {
    tone(ctx, envelope(ctx, out, when, peak, 0.002, length), "sine", when, length, freq, freq * 2.4);
  }
  /** A wooden knock: a short falling tone with a tap of filtered noise. */
  function knock(ctx, out, when, freq, peak, cue) {
    tone(ctx, envelope(ctx, out, when, peak, 0.001, 0.07), "triangle", when, 0.08, freq, freq * 0.8);
    noise(ctx, filter(ctx, envelope(ctx, out, when, peak * 0.4, 0.001, 0.02), "bandpass", freq * 2.2, 3), when, 0.03, cue.t * 17);
  }
  /** A typewriter key: a dry clack and a low thunk. */
  function key(ctx, out, when, peak, cue) {
    noise(ctx, filter(ctx, envelope(ctx, out, when, peak, 0.001, 0.03), "bandpass", 2400 * vary(cue, 0.25), 1.8), when, 0.04, cue.t * 13);
    tone(ctx, envelope(ctx, out, when, peak * 0.6, 0.001, 0.04), "sine", when, 0.05, 140 * vary(cue, 0.1), 90);
  }
  /** Echoes: the same sound again, quieter each time (no feedback loop, so nothing keeps ringing). */
  function echoes(when, count, gap, fall, each) {
    for (let i = 0; i < count; i += 1) each(when + i * gap, fall ** i);
  }
  /** An old tape: a muffled note with a slow pitch wobble (lo-fi). */
  function tape(ctx, out, type, when, length, freq, peak) {
    return wobble(ctx, filter(ctx, envelope(ctx, out, when, peak, 0.01, length), "lowpass", 1600, 0.6), type, when, length, freq, freq, 5.5, freq * 0.006);
  }
  /** Vinyl dust: a few clicks of filtered noise spread over `length`, the same on every play. */
  function crackle(ctx, out, when, length, peak, cue) {
    const count = Math.max(2, Math.min(28, Math.round(length * 7)));
    for (let i = 0; i < count; i += 1) {
      const at = when + length * ((Math.sin(cue.t * 31.3 + i * 7.1) + 1) / 2);
      noise(ctx, filter(ctx, envelope(ctx, out, at, peak * (0.5 + ((i * 37) % 10) / 20), 0.0008, 0.008), "highpass", 2500, 0.7), at, 0.012, i * 3.7 + cue.t);
    }
  }
  const len = (cue, min, max, fallback) => Math.min(max, Math.max(min, cue.d || fallback));

  // Interface: soft app clicks, notification blips and confirmation tones.
  const interface_ = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.2 * level, 0.002, 0.07), "sine", when, 0.08, 700 * vary(cue, 0.08), 1100);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.05 * level, 0.001, 0.01), "highpass", 4000, 0.7), when, 0.02, cue.t * 3);
    },
    tick(ctx, out, when, cue, level) {
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.07 * level, 0.001, 0.012), "highpass", 3800 * vary(cue, 0.2), 0.8), when, 0.02, cue.t * 11);
      tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.001, 0.01), "sine", when, 0.015, 2600 * vary(cue, 0.1));
    },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.07 * level, 0.003, 0.06), "sine", when, 0.07, 1180 * vary(cue, 0.06)); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.15, 0.6, 0.35);
      const band = filter(ctx, swell(ctx, out, when, length, 0.08 * level, 0.3), "bandpass", 1000, 0.9);
      band.frequency.setValueAtTime(1000, when);
      band.frequency.exponentialRampToValueAtTime(3500, when + length * 0.8);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.3 * level, 0.003, 0.12), "sine", when, 0.14, 180, 110); },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.2, 1.4, 0.6);
      tone(ctx, swell(ctx, out, when, length, 0.04 * level, 0.3), "sine", when, length, 500, 1000);
      tone(ctx, envelope(ctx, out, when + length, 0.08 * level, 0.004, 0.14), "sine", when + length, 0.16, NOTE.E6);
      tone(ctx, envelope(ctx, out, when + length + 0.08, 0.08 * level, 0.004, 0.2), "sine", when + length + 0.08, 0.22, NOTE.A5 * 2);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.08 * level, 0.003, 0.06), "sine", when, 0.07, 900, 1500); },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.04 * level, 0.08, 0.5);
      wobble(ctx, pad, "sine", when, 0.6, 440, 440, 5, 4);
      tone(ctx, pad, "sine", when, 0.6, 660);
    },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      for (let i = 0; i < Math.min(40, Math.floor(length / 0.09)); i += 1) {
        tone(ctx, envelope(ctx, out, when + i * 0.09, 0.025 * level, 0.001, 0.012), "sine", when + i * 0.09, 0.02, 2200 + (i % 3) * 180);
      }
    },
    spark(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.08 * level, 0.01, 0.25), "sine", when, 0.28, NOTE.C6);
      tone(ctx, envelope(ctx, out, when + 0.1, 0.08 * level, 0.01, 0.35), "sine", when + 0.1, 0.38, NOTE.G6);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.12]) tone(ctx, envelope(ctx, out, when + offset, 0.06 * level, 0.003, 0.06), "triangle", when + offset, 0.07, NOTE.A5);
    },
    whirr(ctx, out, when, cue, level) { wobble(ctx, swell(ctx, out, when, 0.7, 0.06 * level, 0.4), "sine", when, 0.7, 300, 600, 10, 30); },
  };

  // Glass: crystal clinks, glassy chimes and shimmering sweeps.
  const glass = {
    pop(ctx, out, when, cue, level) { struck(ctx, out, when, 1568 * vary(cue, 0.06), 0.11 * level, 0.45, GLASS); },
    tick(ctx, out, when, cue, level) { struck(ctx, out, when, 3200 * vary(cue, 0.12), 0.03 * level, 0.06, GLASS.slice(0, 2)); },
    soft(ctx, out, when, cue, level, step) { struck(ctx, out, when, climb(NOTE.C6, step), 0.045 * level, 0.3, GLASS); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 0.9, 0.5);
      const band = filter(ctx, swell(ctx, out, when, length, 0.07 * level), "bandpass", 2500, 2);
      band.frequency.setValueAtTime(2500, when);
      band.frequency.exponentialRampToValueAtTime(6000, when + length * 0.8);
      noise(ctx, band, when, length, cue.t * 7);
      struck(ctx, out, when + length * 0.85, NOTE.C7, 0.03 * level, 0.5, GLASS);
    },
    pulse(ctx, out, when, cue, level) {
      struck(ctx, out, when, NOTE.C5, 0.13 * level, 0.7, GLASS);
      tone(ctx, envelope(ctx, out, when, 0.12 * level, 0.004, 0.2), "sine", when, 0.22, 130, 90);
    },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.24, 1.4, 0.6);
      spread(when, length, [NOTE.C6, NOTE.E6, NOTE.G6, NOTE.C7], (at, freq) => struck(ctx, out, at, freq, 0.04 * level, 0.35, GLASS));
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.003, 0.1), "sine", when, 0.12, 1800, 4200); },
    hum(ctx, out, when, cue, level) {
      const pad = envelope(ctx, out, when, 0.04 * level, 0.3, 0.6);
      wobble(ctx, pad, "sine", when, 0.95, NOTE.A5, NOTE.A5, 5, 6);
      wobble(ctx, pad, "sine", when, 0.95, NOTE.E6, NOTE.E6, 5.5, 8);
    },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.025 * level, 0.1), "bandpass", 5200, 3), when, length, cue.t * 5);
      for (let i = 0; i < Math.floor(length / 0.3); i += 1) struck(ctx, out, when + 0.15 + i * 0.3, climb(NOTE.C6, i), 0.015 * level, 0.2, GLASS.slice(0, 2));
    },
    spark(ctx, out, when, cue, level) {
      struck(ctx, out, when, NOTE.E6, 0.06 * level, 0.8, GLASS);
      struck(ctx, out, when + 0.08, 1975.53, 0.05 * level, 0.9, GLASS);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.11]) struck(ctx, out, when + offset, 1760, 0.045 * level, 0.12, GLASS.slice(0, 2));
    },
    whirr(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, swell(ctx, out, when, 0.7, 0.05 * level), "bandpass", 1200, 1), "triangle", when, 0.7, 400, 1200, 14, 30);
    },
  };

  // Wood: wooden knocks, kalimba notes and a shaker.
  const kalimba = (ctx, out, when, freq, peak, length = 0.45) => bar(ctx, out, when, freq, peak, length, 5.4);
  const wood = {
    pop(ctx, out, when, cue, level) {
      knock(ctx, out, when, 700 * vary(cue, 0.1), 0.16 * level, cue);
      kalimba(ctx, out, when + 0.01, NOTE.C5, 0.08 * level, 0.4);
    },
    tick(ctx, out, when, cue, level) { knock(ctx, out, when, 1400 * vary(cue, 0.15), 0.06 * level, cue); },
    soft(ctx, out, when, cue, level, step) { kalimba(ctx, out, when, climb(NOTE.C5, step), 0.07 * level, 0.35); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 0.9, 0.5);
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.08 * level, 0.5), "highpass", 5000, 0.7), when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.35 * level, 0.003, 0.25), "sine", when, 0.28, 160, 105);
      knock(ctx, out, when, 300, 0.12 * level, cue);
    },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.24, 1.4, 0.6);
      spread(when, length, [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], (at, freq) => kalimba(ctx, out, at, freq, 0.06 * level, 0.45));
    },
    zip(ctx, out, when, cue, level) {
      [900, 1000, 1150].forEach((freq, index) => knock(ctx, out, when + index * 0.04, freq, 0.06 * level, cue));
    },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.06 * level, 0.08, 0.6), "lowpass", 700, 0.7);
      tone(ctx, low, "triangle", when, 0.75, NOTE.G3);
      tone(ctx, low, "triangle", when, 0.75, 294);
    },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.045 * level, 0.1), "bandpass", 1500, 1.2), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      kalimba(ctx, out, when, NOTE.E6, 0.06 * level, 0.6);
      kalimba(ctx, out, when + 0.09, NOTE.G6, 0.055 * level, 0.7);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.11]) knock(ctx, out, when + offset, 1200, 0.07 * level, cue);
    },
    whirr(ctx, out, when, cue, level) {
      // A wooden ratchet that speeds up
      let at = when;
      for (let i = 0; i < 9; i += 1) { knock(ctx, out, at, 800 + i * 40, 0.05 * level, cue); at += 0.11 - i * 0.009; }
    },
  };

  // Water: droplets, bubbles and soft liquid swirls. No typing by default.
  const water = {
    pop(ctx, out, when, cue, level) { drop(ctx, out, when, 700 * vary(cue, 0.15), 0.2 * level, 0.12); },
    tick(ctx, out, when, cue, level) { drop(ctx, out, when, 1500 * vary(cue, 0.2), 0.05 * level, 0.04); },
    soft(ctx, out, when, cue, level) { drop(ctx, out, when, 1000 * vary(cue, 0.15), 0.09 * level, 0.08); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 1, 0.6);
      const low = filter(ctx, swell(ctx, out, when, length, 0.1 * level, 0.5), "lowpass", 400, 0.8);
      low.frequency.setValueAtTime(400, when);
      low.frequency.exponentialRampToValueAtTime(1500, when + length * 0.7);
      noise(ctx, low, when, length, cue.t * 7);
      [0.3, 0.5, 0.7].forEach((share, index) => drop(ctx, out, when + length * share, 600 + index * 250, 0.05 * level, 0.08));
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.3 * level, 0.004, 0.25), "sine", when, 0.28, 120, 260); },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.2, 1.6, 0.6);
      const count = Math.max(3, Math.min(20, Math.round(length / 0.08)));
      for (let i = 0; i < count; i += 1) drop(ctx, out, when + (length * i) / count, 500 + (1000 * i) / count, 0.06 * level, 0.07);
    },
    zip(ctx, out, when, cue, level) { [0, 0.04, 0.08].forEach((offset, index) => drop(ctx, out, when + offset, 800 + index * 300, 0.07 * level, 0.06)); },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.07 * level, 0.15, 0.8), "lowpass", 500, 0.8);
      wobble(ctx, low, "sine", when, 1, 110, 110, 3, 3);
      wobble(ctx, low, "sine", when, 1, 165, 165, 2.4, 4);
    },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.03 * level, 0.15), "bandpass", 900, 1), when, length, cue.t * 5);
      for (let i = 0; i < Math.floor(length / 0.4); i += 1) drop(ctx, out, when + 0.2 + i * 0.4, 900 + (i % 3) * 200, 0.03 * level, 0.06);
    },
    spark(ctx, out, when, cue, level) {
      drop(ctx, out, when, 1800, 0.08 * level, 0.1);
      drop(ctx, out, when + 0.08, 2400, 0.07 * level, 0.1);
    },
    beep(ctx, out, when, cue, level) { for (const offset of [0, 0.12]) drop(ctx, out, when + offset, 1300, 0.07 * level, 0.07); },
    whirr(ctx, out, when, cue, level) {
      const band = filter(ctx, swell(ctx, out, when, 0.9, 0.08 * level, 0.5), "bandpass", 300, 2);
      band.frequency.setValueAtTime(300, when);
      band.frequency.exponentialRampToValueAtTime(1200, when + 0.9);
      noise(ctx, band, when, 0.9, cue.t * 9);
    },
  };

  // Industrial: metallic clanks, hydraulic hisses and machine motors, typing included.
  const industrial = {
    pop(ctx, out, when, cue, level) {
      struck(ctx, out, when, 320 * vary(cue, 0.1), 0.14 * level, 0.35, METAL);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.001, 0.03), "bandpass", 3000, 1.2), when, 0.04, cue.t * 3);
    },
    tick(ctx, out, when, cue, level) { struck(ctx, out, when, 2200 * vary(cue, 0.15), 0.035 * level, 0.04, METAL.slice(0, 3)); },
    soft(ctx, out, when, cue, level) { struck(ctx, out, when, 880 * vary(cue, 0.08), 0.05 * level, 0.15, METAL); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 1, 0.6);
      const high = filter(ctx, swell(ctx, out, when, length, 0.1 * level, 0.15), "highpass", 3000, 0.7);
      high.frequency.setValueAtTime(3000, when);
      high.frequency.exponentialRampToValueAtTime(1500, when + length);
      noise(ctx, high, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.45 * level, 0.004, 0.3), "sine", when, 0.32, 60, 35);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.12 * level, 0.002, 0.08), "lowpass", 300, 0.7), when, 0.1, cue.t * 3);
      struck(ctx, out, when, 110, 0.05 * level, 0.5, METAL);
    },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 1.8, 0.7);
      tone(ctx, filter(ctx, swell(ctx, out, when, length, 0.06 * level, 0.3), "lowpass", 700, 4), "sawtooth", when, length, 90, 220);
    },
    zip(ctx, out, when, cue, level) {
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.1 * level, 0.003, 0.11), "bandpass", 2000, 2), when, 0.14, cue.t * 13);
    },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.08 * level, 0.03, 0.6), "lowpass", 400, 1.2);
      tone(ctx, low, "sawtooth", when, 0.7, 50);
      tone(ctx, low, "sawtooth", when, 0.7, 100.4);
    },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.05 * level, 0.1), "bandpass", 3600, 5), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      struck(ctx, out, when, 2600, 0.05 * level, 0.5, METAL);
      for (const offset of [0.02, 0.07, 0.13]) noise(ctx, filter(ctx, envelope(ctx, out, when + offset, 0.06 * level, 0.001, 0.02), "highpass", 6000, 0.7), when + offset, 0.03, cue.t * 19 + offset);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.16]) tone(ctx, filter(ctx, envelope(ctx, out, when + offset, 0.05 * level, 0.004, 0.1), "lowpass", 2500, 0.7), "square", when + offset, 0.12, 1000);
    },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.9, 0.08 * level, 0.5), "lowpass", 300, 3);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(1100, when + 0.9);
      tone(ctx, low, "sawtooth", when, 0.9, 40, 120);
      noise(ctx, filter(ctx, swell(ctx, out, when, 0.9, 0.02 * level, 0.5), "lowpass", 900, 0.7), when, 0.9, cue.t * 9);
    },
  };

  // Typewriter: keys, a carriage bell and paper, typing included.
  const typewriter = {
    pop(ctx, out, when, cue, level) {
      key(ctx, out, when, 0.25 * level, cue);
      tone(ctx, envelope(ctx, out, when, 0.12 * level, 0.002, 0.06), "sine", when, 0.07, 220, 160);
    },
    tick(ctx, out, when, cue, level) { key(ctx, out, when, 0.15 * level, cue); },
    soft(ctx, out, when, cue, level) { key(ctx, out, when, 0.08 * level, cue); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 0.9, 0.5);
      const band = filter(ctx, swell(ctx, out, when, length, 0.09 * level, 0.4), "bandpass", 1200, 0.9);
      band.frequency.setValueAtTime(1200, when);
      band.frequency.exponentialRampToValueAtTime(2400, when + length);
      noise(ctx, band, when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.35 * level, 0.003, 0.2), "sine", when, 0.22, 110, 70);
      key(ctx, out, when, 0.15 * level, cue);
    },
    sweep(ctx, out, when, cue, level) {
      // The carriage return: a ratchet, then the bell
      const length = len(cue, 0.25, 1.6, 0.6);
      const count = Math.min(30, Math.floor(length / 0.04));
      for (let i = 0; i < count; i += 1) noise(ctx, filter(ctx, envelope(ctx, out, when + i * 0.04, 0.04 * level, 0.001, 0.012), "bandpass", 3200, 2), when + i * 0.04, 0.02, cue.t * 3 + i);
      chime(ctx, out, when + length, 2093, 0.06 * level, 0.9);
    },
    zip(ctx, out, when, cue, level) { noise(ctx, filter(ctx, swell(ctx, out, when, 0.16, 0.07 * level, 0.3), "highpass", 2000, 0.7), when, 0.16, cue.t * 13); },
    hum(ctx, out, when, cue, level) { tone(ctx, filter(ctx, envelope(ctx, out, when, 0.05 * level, 0.05, 0.5), "lowpass", 300, 1), "sawtooth", when, 0.6, 60); },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      const strokes = ctx.createGain();
      strokes.gain.value = 0.6;
      strokes.connect(swell(ctx, out, when, length, 0.055 * level, 0.08));
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 9;
      depth.gain.value = 0.4;
      lfo.connect(depth);
      depth.connect(strokes.gain);
      lfo.start(when);
      lfo.stop(when + length + 0.1);
      noise(ctx, filter(ctx, strokes, "bandpass", 2800, 1.4), when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) { chime(ctx, out, when, 2093, 0.07 * level, 1.1); },
    beep(ctx, out, when, cue, level) { for (const offset of [0, 0.09]) key(ctx, out, when + offset, 0.12 * level, cue); },
    whirr(ctx, out, when, cue, level) {
      const low = filter(ctx, swell(ctx, out, when, 0.7, 0.07 * level, 0.5), "lowpass", 800, 0.8);
      low.frequency.setValueAtTime(800, when);
      low.frequency.exponentialRampToValueAtTime(1600, when + 0.7);
      noise(ctx, low, when, 0.7, cue.t * 9);
      for (let i = 0; i < 6; i += 1) noise(ctx, filter(ctx, envelope(ctx, out, when + i * 0.1, 0.03 * level, 0.001, 0.01), "bandpass", 3000, 2), when + i * 0.1, 0.02, cue.t + i);
    },
  };

  // Alert: sharp beeps, siren sweeps and warning tones, typing included (like a telex).
  const alert = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, filter(ctx, envelope(ctx, out, when, 0.07 * level, 0.002, 0.08), "lowpass", 3000, 0.7), "square", when, 0.1, 880);
      tone(ctx, envelope(ctx, out, when, 0.05 * level, 0.002, 0.08), "sine", when, 0.1, 1760);
    },
    tick(ctx, out, when, cue, level) { tone(ctx, filter(ctx, envelope(ctx, out, when, 0.03 * level, 0.001, 0.012), "lowpass", 4000, 0.7), "square", when, 0.02, 2000 * vary(cue, 0.05)); },
    soft(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.003, 0.06), "sine", when, 0.07, 1320); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 1, 0.5);
      tone(ctx, swell(ctx, out, when, length, 0.06 * level, 0.6), "triangle", when, length, 600, 1200);
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.03 * level, 0.6), "bandpass", 1500, 0.8), when, length, cue.t * 7);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, filter(ctx, envelope(ctx, out, when, 0.16 * level, 0.004, 0.22), "lowpass", 500, 0.8), "square", when, 0.25, 110); },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 1.8, 0.7);
      const low = filter(ctx, swell(ctx, out, when, length, 0.06 * level, 0.3), "lowpass", 600, 1);
      low.frequency.setValueAtTime(600, when);
      low.frequency.exponentialRampToValueAtTime(2400, when + length);
      tone(ctx, low, "sawtooth", when, length, 300, 900);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.07 * level, 0.003, 0.1), "sine", when, 0.12, 1400, 700); },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.05 * level, 0.02, 0.55), "lowpass", 900, 0.8);
      tone(ctx, low, "square", when, 0.6, 220);
      tone(ctx, low, "square", when, 0.6, 233);
    },
    trace(ctx, out, when, cue, level) {
      // A radar scanning: a quiet blip every quarter second
      const length = len(cue, 0.3, 4, 1);
      for (let i = 0; i < Math.floor(length / 0.25) + 1; i += 1) tone(ctx, envelope(ctx, out, when + i * 0.25, 0.025 * level, 0.003, 0.05), "sine", when + i * 0.25, 0.06, 2200);
    },
    spark(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.08 * level, 0.003, 0.18), "sine", when, 0.2, 1760);
      tone(ctx, envelope(ctx, out, when + 0.15, 0.08 * level, 0.003, 0.3), "sine", when + 0.15, 0.32, 1318.51);
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.1, 0.2]) tone(ctx, filter(ctx, envelope(ctx, out, when + offset, 0.05 * level, 0.002, 0.05), "lowpass", 3000, 0.7), "square", when + offset, 0.06, 1000);
    },
    whirr(ctx, out, when, cue, level) { wobble(ctx, swell(ctx, out, when, 0.9, 0.06 * level, 0.3), "sine", when, 0.9, 700, 700, 6, 200); },
  };

  // Space: sonar pings with echoes, wide drones and slow shimmers. No typing by default.
  const space = {
    pop(ctx, out, when, cue, level) {
      echoes(when, 3, 0.18, 0.45, (at, fall) => tone(ctx, envelope(ctx, out, at, 0.12 * level * fall, 0.004, 0.45), "sine", at, 0.5, 1200 * vary(cue, 0.05)));
    },
    tick(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.03 * level, 0.001, 0.04), "sine", when, 0.05, 2400 * vary(cue, 0.1)); },
    soft(ctx, out, when, cue, level) {
      echoes(when, 2, 0.16, 0.4, (at, fall) => tone(ctx, envelope(ctx, out, at, 0.06 * level * fall, 0.004, 0.25), "sine", at, 0.28, 900));
    },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.4, 1.2, 0.8);
      const low = filter(ctx, swell(ctx, out, when, length, 0.1 * level, 0.6), "lowpass", 200, 0.7);
      low.frequency.setValueAtTime(200, when);
      low.frequency.exponentialRampToValueAtTime(1200, when + length * 0.7);
      noise(ctx, low, when, length, cue.t * 7);
      tone(ctx, swell(ctx, out, when, length, 0.08 * level, 0.6), "sine", when, length, 50);
    },
    pulse(ctx, out, when, cue, level) {
      echoes(when, 2, 0.3, 0.35, (at, fall) => tone(ctx, envelope(ctx, out, at, 0.45 * level * fall, 0.005, 0.55), "sine", at, 0.6, 70, 40));
    },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 2, 0.8);
      tone(ctx, swell(ctx, out, when, length, 0.05 * level, 0.5), "sine", when, length, 300, 1200);
      tone(ctx, swell(ctx, out, when, length, 0.02 * level, 0.5), "triangle", when, length, 600, 2400);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.06 * level, 0.003, 0.1), "sine", when, 0.12, 2000, 600); },
    hum(ctx, out, when, cue, level) {
      const low = filter(ctx, envelope(ctx, out, when, 0.07 * level, 0.25, 1), "lowpass", 300, 0.8);
      tone(ctx, low, "sawtooth", when, 1.3, 55);
      tone(ctx, low, "sawtooth", when, 1.3, 55.7);
    },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      const band = filter(ctx, swell(ctx, out, when, length, 0.035 * level, 0.15), "bandpass", 2400, 4);
      band.frequency.setValueAtTime(2400, when);
      band.frequency.exponentialRampToValueAtTime(3600, when + length);
      noise(ctx, band, when, length, cue.t * 5);
    },
    spark(ctx, out, when, cue, level) {
      echoes(when, 3, 0.2, 0.45, (at, fall) => chime(ctx, out, at, 1760, 0.05 * level * fall, 0.7));
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.16]) echoes(when + offset, 2, 0.08, 0.35, (at, fall) => tone(ctx, envelope(ctx, out, at, 0.05 * level * fall, 0.003, 0.06), "sine", at, 0.07, 1320));
    },
    whirr(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, swell(ctx, out, when, 1, 0.06 * level, 0.5), "lowpass", 600, 1), "sawtooth", when, 1, 80, 160, 4, 6);
    },
  };

  // Cartoon: boings, slide whistles, squeaks and pops. No typing by default.
  const cartoon = {
    pop(ctx, out, when, cue, level) {
      tone(ctx, envelope(ctx, out, when, 0.22 * level, 0.002, 0.06), "sine", when, 0.07, 300, 1400);
      noise(ctx, filter(ctx, envelope(ctx, out, when, 0.06 * level, 0.001, 0.015), "bandpass", 2000, 1), when, 0.02, cue.t * 3);
    },
    tick(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.04 * level, 0.001, 0.02), "sine", when, 0.025, 2500 * vary(cue, 0.1), 3200); },
    soft(ctx, out, when, cue, level, step) { tone(ctx, envelope(ctx, out, when, 0.07 * level, 0.002, 0.09), "triangle", when, 0.1, climb(NOTE.C6, step)); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 1, 0.5);
      wobble(ctx, swell(ctx, out, when, length, 0.06 * level, 0.4), "sine", when, length, 400, 1600, 7, 25);
    },
    pulse(ctx, out, when, cue, level) { wobble(ctx, envelope(ctx, out, when, 0.25 * level, 0.004, 0.4), "sine", when, 0.42, 150, 300, 12, 40); },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.25, 1.6, 0.6);
      wobble(ctx, swell(ctx, out, when, length, 0.06 * level, 0.3), "sine", when, length, 500, 2000, 6, 30);
    },
    zip(ctx, out, when, cue, level) { tone(ctx, envelope(ctx, out, when, 0.07 * level, 0.003, 0.09), "triangle", when, 0.1, 600, 2400); },
    hum(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, envelope(ctx, out, when, 0.06 * level, 0.03, 0.5), "bandpass", 900, 1.5), "sawtooth", when, 0.55, 220, 220, 6, 5);
    },
    trace(ctx, out, when, cue, level) {
      // A scribble: short slides up and down
      const length = len(cue, 0.3, 4, 1);
      for (let i = 0; i < Math.min(26, Math.floor(length / 0.15)); i += 1) {
        const up = i % 2 === 0;
        tone(ctx, envelope(ctx, out, when + i * 0.15, 0.025 * level, 0.01, 0.1), "sine", when + i * 0.15, 0.13, up ? 700 : 1100, up ? 1100 : 700);
      }
    },
    spark(ctx, out, when, cue, level) {
      [NOTE.C6, NOTE.E6, NOTE.G6].forEach((freq, index) => tone(ctx, envelope(ctx, out, when + index * 0.05, 0.06 * level, 0.002, 0.15), "triangle", when + index * 0.05, 0.17, freq * 2));
    },
    beep(ctx, out, when, cue, level) {
      for (const offset of [0, 0.15]) tone(ctx, filter(ctx, envelope(ctx, out, when + offset, 0.07 * level, 0.005, 0.1), "lowpass", 1500, 1), "square", when + offset, 0.12, 330);
    },
    whirr(ctx, out, when, cue, level) { wobble(ctx, swell(ctx, out, when, 0.8, 0.06 * level, 0.6), "triangle", when, 0.8, 200, 700, 18, 40); },
  };

  // Lo-fi: muffled keys, warm detuned notes and vinyl crackle. No typing by default.
  const lofi = {
    pop(ctx, out, when, cue, level) {
      tape(ctx, out, "triangle", when, 0.4, NOTE.E5 * vary(cue, 0.02), 0.14 * level);
      crackle(ctx, out, when, 0.15, 0.04 * level, cue);
    },
    tick(ctx, out, when, cue, level) { noise(ctx, filter(ctx, envelope(ctx, out, when, 0.07 * level, 0.001, 0.02), "lowpass", 1500, 0.7), when, 0.03, cue.t * 11); },
    soft(ctx, out, when, cue, level, step) { tape(ctx, out, "triangle", when, 0.25, climb(NOTE.C5, step), 0.06 * level); },
    whoosh(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 1, 0.6);
      const low = filter(ctx, swell(ctx, out, when, length, 0.09 * level, 0.5), "lowpass", 300, 0.6);
      low.frequency.setValueAtTime(300, when);
      low.frequency.exponentialRampToValueAtTime(1100, when + length * 0.7);
      noise(ctx, low, when, length, cue.t * 7);
      crackle(ctx, out, when, length, 0.03 * level, cue);
    },
    pulse(ctx, out, when, cue, level) { tone(ctx, filter(ctx, envelope(ctx, out, when, 0.4 * level, 0.004, 0.25), "lowpass", 400, 0.7), "sine", when, 0.28, 90, 50); },
    sweep(ctx, out, when, cue, level) {
      const length = len(cue, 0.24, 1.4, 0.6);
      spread(when, length, [NOTE.C5, NOTE.E5, NOTE.G5, 987.77], (at, freq) => tape(ctx, out, "triangle", at, 0.4, freq, 0.06 * level));
    },
    zip(ctx, out, when, cue, level) { tone(ctx, filter(ctx, envelope(ctx, out, when, 0.06 * level, 0.004, 0.1), "lowpass", 1600, 0.6), "sine", when, 0.12, 600, 900); },
    hum(ctx, out, when, cue, level) {
      for (const freq of [NOTE.C4, NOTE.E4, 493.88]) tape(ctx, out, "sine", when, 0.9, freq, 0.035 * level);
      crackle(ctx, out, when, 0.9, 0.025 * level, cue);
    },
    trace(ctx, out, when, cue, level) {
      const length = len(cue, 0.3, 4, 1);
      noise(ctx, filter(ctx, swell(ctx, out, when, length, 0.02 * level, 0.15), "lowpass", 1200, 0.6), when, length, cue.t * 5);
      crackle(ctx, out, when, length, 0.045 * level, cue);
    },
    spark(ctx, out, when, cue, level) {
      tape(ctx, out, "sine", when, 0.6, NOTE.E6, 0.06 * level);
      tape(ctx, out, "sine", when + 0.06, 0.6, 1975.53, 0.04 * level);
    },
    beep(ctx, out, when, cue, level) { for (const offset of [0, 0.14]) tape(ctx, out, "triangle", when + offset, 0.12, NOTE.G5, 0.06 * level); },
    whirr(ctx, out, when, cue, level) {
      wobble(ctx, filter(ctx, swell(ctx, out, when, 0.8, 0.06 * level, 0.5), "lowpass", 500, 0.8), "sawtooth", when, 0.8, 60, 140, 5, 4);
      crackle(ctx, out, when, 0.8, 0.025 * level, cue);
    },
  };

  const styles = { technical, serious, corporate, cheerful, minimal, calm, cinematic, elegant, retro, futuristic, interface: interface_, glass, wood, water, industrial, typewriter, alert, space, cartoon, lofi };

  // Loudness balance, from measuring every sound (its loudest 50 ms, rendered
  // offline): the gain brings each style near the technical one (minimal stays
  // a little quieter), and the trims lift the sounds that came out far below
  // the rest of their style.
  const balance = {
    technical: { gain: 1, trim: {} },
    serious: { gain: 1.27, trim: { tick: 2.3, trace: 1.4 } },
    corporate: { gain: 1.33, trim: { whirr: 1.4, trace: 1.2 } },
    cheerful: { gain: 1.12, trim: {} },
    minimal: { gain: 1.84, trim: { tick: 1.2 } },
    calm: { gain: 1.46, trim: { whirr: 1.7, trace: 1.3 } },
    cinematic: { gain: 0.71, trim: { tick: 4.7 } },
    elegant: { gain: 1.36, trim: { trace: 1.6 } },
    retro: { gain: 1.78, trim: { trace: 1.2 } },
    futuristic: { gain: 1.58, trim: { tick: 1.3 } },
    interface: { gain: 1, trim: { tick: 1.3, whoosh: 1.2, trace: 3, beep: 1.2 } },
    glass: { gain: 1.52, trim: {} },
    wood: { gain: 0.93, trim: { trace: 1.5, whirr: 1.2 } },
    water: { gain: 1.64, trim: { whirr: 1.6 } },
    industrial: { gain: 1, trim: { zip: 2.6, trace: 1.6 } },
    typewriter: { gain: 1.61, trim: {} },
    alert: { gain: 1.23, trim: { tick: 1.6, trace: 1.1 } },
    space: { gain: 1.15, trim: { tick: 1.3, trace: 1.8 } },
    cartoon: { gain: 1.25, trim: { tick: 1.3, hum: 1.3 } },
    lofi: { gain: 1.19, trim: { tick: 3, whoosh: 1.2, trace: 1.6 } },
  };

  /**
   * Plays a timeline (`{ cues }`). `from` skips that many seconds, `at` is the
   * context time of second 0 (default: now), `destination` another output (a
   * MediaStreamDestination to record). `ahead` is how far ahead sounds are
   * scheduled (Infinity for an OfflineAudioContext, which renders in one go).
   * Returns `{ stop }`.
   */
  function play(timeline, { volume = 0.7, style = null, from = 0, at = null, context: ctx = null, destination = null, ahead = 1.5 } = {}) {
    const audio = ctx || context();
    if (!audio || !timeline || !timeline.cues || !timeline.cues.length || volume <= 0) return { stop() {} };
    // The timeline's style (or the one asked for); a missing sound falls back to the technical one.
    const name = styles[style || timeline.style] ? style || timeline.style : "technical";
    const kit = styles[name];
    const { gain, trim } = balance[name];
    const bus = audio.createGain();
    bus.gain.value = Math.min(1, Math.max(0, volume)) * gain;
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 8;
    bus.connect(limiter);
    limiter.connect(destination || audio.destination);
    const zero = (at === null ? audio.currentTime + 0.05 : at) - from;
    const timers = [];
    // Sounds are scheduled a little ahead in batches, so a long timeline does
    // not build thousands of nodes at once.
    let next = 0;
    const voiceOf = (kind) => kit[kind] || technical[kind];
    const cues = timeline.cues.filter((cue) => cue.t + (cue.d || 0) >= from - 0.02 && technical[cue.k]);
    // Each kind counts its own sounds, so a style can walk up a scale (letter by letter).
    const steps = {};
    function pump() {
      const horizon = audio.currentTime + ahead;
      while (next < cues.length && zero + cues[next].t <= horizon) {
        const cue = cues[next];
        const count = Math.max(1, Math.min(64, cue.n || 1));
        for (let i = 0; i < count; i += 1) {
          const when = zero + cue.t + (count > 1 ? (i * (cue.d || 0)) / count : 0);
          if (when < audio.currentTime - 0.01) continue;
          const step = steps[cue.k] || 0;
          steps[cue.k] = step + 1;
          const level = (cue.g === undefined ? 1 : cue.g) * (trim[cue.k] || 1);
          voiceOf(cue.k)(audio, bus, Math.max(audio.currentTime, when), count > 1 ? { ...cue, i } : cue, level, step);
        }
        next += 1;
      }
      if (next < cues.length) timers.push(setTimeout(pump, 500));
    }
    pump();
    return {
      stop() {
        timers.forEach(clearTimeout);
        next = cues.length;
        try {
          bus.gain.setTargetAtTime(0, audio.currentTime, 0.02);
          setTimeout(() => limiter.disconnect(), 200);
        } catch (error) {
          limiter.disconnect();
        }
      },
    };
  }

  return { available: Boolean(Context), context, play, kinds: Object.keys(technical), styles: Object.keys(styles), voices: (style) => Object.keys(styles[style] || {}) };
}
