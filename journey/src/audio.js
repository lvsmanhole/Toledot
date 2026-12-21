// Ambient sound, synthesized in the browser (no recordings): a low drone, a high shimmer for light,
// wind, running water, birdsong, and fire; for the Revelation, a voice as of a trumpet, the sound of many
// waters, and thunder. Scenes set target levels 0..1 each frame; the mixer glides.

export const LAYERS = ["drone", "shimmer", "wind", "water", "birds", "fire", "trumpet", "waters", "thunder", "pipes"];

/** Thunder is struck, not held: each rise of its level above one half is one clap (seven rises, seven thunders). */
export function thunderClaps(prev, next) {
  return prev <= 0.5 && next > 0.5 ? 1 : 0;
}

// The tabrets and pipes: a frame drum on every beat under a breathy double-reed tune, 8 bars of 4 beats.
const BPM = 84;
export const BEAT = 60 / BPM;
const BARS = 8;
const BEATS = BARS * 4;
// D Dorian, as semitones above D4: [semitones, beats held], four phrases of 8 beats.
const TUNE = [
  [0, 2], [3, 1], [5, 1], [7, 2], [5, 1], [3, 1],
  [3, 2], [5, 1], [7, 1], [10, 2], [7, 1], [5, 1],
  [12, 2], [10, 1], [7, 1], [5, 2], [7, 1], [10, 1],
  [12, 1], [10, 1], [7, 2], [5, 1], [3, 1], [0, 2],
];
// the note that begins on each of the 32 beats, if any
const BEAT_NOTES = new Array(BEATS).fill(null);
{
  let at = 0;
  for (const n of TUNE) { BEAT_NOTES[at] = n; at += n[1]; }
}

/** The drum's light: a pulse on every beat, the first of each bar stronger, 0..1, scaled by level. Pure; works with sound off. */
export function music(time, level) {
  const l = Math.max(0, Math.min(1, level || 0));
  if (l === 0 || !Number.isFinite(time)) return 0;
  const beats = time / BEAT;
  const beat = Math.floor(beats);
  const phase = (beats - beat) * BEAT; // seconds since the stroke
  const accent = ((beat % 4) + 4) % 4 === 0 ? 1 : 0.7;
  return l * accent * Math.exp(-phase * 7);
}

function noiseBuffer(ctx, seconds = 4) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brownish
    data[i] = white * 0.5 + last * 3;
  }
  return buffer;
}

export class Ambience {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.gains = {};
    this.levels = Object.fromEntries(LAYERS.map((k) => [k, 0]));
  }

  async enable() {
    if (!this.ctx) this.build();
    await this.ctx.resume();
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.8);
  }

  disable() {
    if (!this.ctx) return;
    this.enabled = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
  }

  build() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
    const noise = noiseBuffer(ctx);
    const layer = (name) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.master);
      this.gains[name] = g;
      return g;
    };
    const loopNoise = () => {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.loopStart = Math.random();
      src.start(0, Math.random() * 3);
      return src;
    };

    // drone: two detuned low tones through a slowly breathing lowpass
    {
      const out = layer("drone");
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 220;
      filter.connect(out);
      for (const [f, type, gain] of [[55, "sawtooth", 0.05], [55.4, "triangle", 0.18], [82.4, "sine", 0.12], [27.5, "sine", 0.25]]) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = gain;
        o.connect(g).connect(filter);
        o.start();
      }
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain).connect(filter.frequency);
      lfo.start();
    }
    // shimmer: high partials with slow tremolo
    {
      const out = layer("shimmer");
      for (const [f, rate] of [[880, 0.13], [1318.5, 0.09], [1760, 0.17], [2637, 0.07]]) {
        const o = ctx.createOscillator();
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = 0.015;
        const trem = ctx.createOscillator();
        trem.frequency.value = rate;
        const tg = ctx.createGain();
        tg.gain.value = 0.012;
        trem.connect(tg).connect(g.gain);
        o.connect(g).connect(out);
        o.start();
        trem.start();
      }
    }
    // wind: band-passed noise with a wandering centre
    {
      const out = layer("wind");
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 500;
      bp.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.value = 0.5;
      loopNoise().connect(bp).connect(g).connect(out);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.11;
      const lg = ctx.createGain();
      lg.gain.value = 300;
      lfo.connect(lg).connect(bp.frequency);
      lfo.start();
      const gust = ctx.createOscillator();
      gust.frequency.value = 0.07;
      const gg = ctx.createGain();
      gg.gain.value = 0.3;
      gust.connect(gg).connect(g.gain);
      gust.start();
    }
    // water: low-passed noise with fast flutter
    {
      const out = layer("water");
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1100;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 180;
      const g = ctx.createGain();
      g.gain.value = 0.35;
      loopNoise().connect(hp).connect(lp).connect(g).connect(out);
      const flutter = ctx.createOscillator();
      flutter.frequency.value = 5.3;
      const fg = ctx.createGain();
      fg.gain.value = 0.12;
      flutter.connect(fg).connect(g.gain);
      flutter.start();
    }
    // fire: crackle from bright noise with random gain spikes, scheduled
    {
      const out = layer("fire");
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1600;
      bp.Q.value = 0.6;
      const roar = ctx.createBiquadFilter();
      roar.type = "lowpass";
      roar.frequency.value = 300;
      const crackle = ctx.createGain();
      crackle.gain.value = 0;
      const rg = ctx.createGain();
      rg.gain.value = 0.6;
      loopNoise().connect(bp).connect(crackle).connect(out);
      loopNoise().connect(roar).connect(rg).connect(out);
      this.crackle = crackle;
    }
    // trumpet: a brass voice, stacked harmonics of a low B flat through a swelling lowpass, with slow vibrato
    {
      const out = layer("trumpet");
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1400;
      lp.Q.value = 2;
      lp.connect(out);
      const vib = ctx.createOscillator();
      vib.frequency.value = 4.8;
      const vg = ctx.createGain();
      vg.gain.value = 1.6;
      vib.connect(vg);
      vib.start();
      for (const [f, gain] of [[116.5, 0.16], [233, 0.12], [349.5, 0.07], [466, 0.05], [582.5, 0.03]]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        vg.connect(o.frequency);
        const g = ctx.createGain();
        g.gain.value = gain;
        o.connect(g).connect(lp);
        o.start();
      }
      const swell = ctx.createOscillator();
      swell.frequency.value = 0.18;
      const sg = ctx.createGain();
      sg.gain.value = 500;
      swell.connect(sg).connect(lp.frequency);
      swell.start();
    }
    // many waters: a deep, heavy roar (low-passed noise with a slow surge), not the brook of "water"
    {
      const out = layer("waters");
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 420;
      const g = ctx.createGain();
      g.gain.value = 0.9;
      loopNoise().connect(lp).connect(g).connect(out);
      const surge = ctx.createOscillator();
      surge.frequency.value = 0.09;
      const sg = ctx.createGain();
      sg.gain.value = 0.35;
      surge.connect(sg).connect(g.gain);
      surge.start();
    }
    // thunder: claps are scheduled one at a time (see update); the layer gain stays open
    {
      this.thunderOut = layer("thunder");
      this.thunderOut.gain.value = 1;
      this.thunderNoise = noise;
    }
    // tabrets and pipes: notes and drum strokes are scheduled a beat ahead (see update); the layer gain stays open
    {
      this.pipesOut = layer("pipes");
      const room = ctx.createBiquadFilter();
      room.type = "lowpass";
      room.frequency.value = 2600;
      room.connect(this.pipesOut);
      this.pipesBus = room;
      this.nextBeatTime = 0;
      this.beatIndex = 0;
    }
    this.birdsOut = layer("birds");
    this.nextChirp = 0;
    this.nextCrackle = 0;
  }

  chirp(t) {
    const { ctx } = this;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const base = 2600 + Math.random() * 1800;
    const notes = 2 + Math.floor(Math.random() * 4);
    g.gain.value = 0;
    for (let i = 0; i < notes; i++) {
      const s = t + i * 0.11;
      o.frequency.setValueAtTime(base, s);
      o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), s + 0.07);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.05, s + 0.015);
      g.gain.linearRampToValueAtTime(0, s + 0.09);
    }
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    o.connect(g).connect(pan).connect(this.birdsOut);
    o.start(t);
    o.stop(t + notes * 0.11 + 0.1);
  }

  /** One frame-drum stroke: a soft sine thump that falls in pitch, with a brief skin-rub of filtered noise. */
  tabret(t, accent) {
    const { ctx } = this;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5 * accent, t + 0.008);
    g.gain.setTargetAtTime(0, t + 0.01, 0.09);
    o.connect(g).connect(this.pipesOut);
    o.start(t);
    o.stop(t + 0.7);
    const src = ctx.createBufferSource();
    src.buffer = this.thunderNoise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 900;
    bp.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.12 * accent, t);
    ng.gain.setTargetAtTime(0, t, 0.025);
    src.connect(bp).connect(ng).connect(this.pipesOut);
    src.start(t, Math.random() * 2);
    src.stop(t + 0.3);
  }

  /** One double-reed note: two slightly detuned reeds through a bandpass, with a little breath and a swell. */
  pipe(t, semis, beats) {
    const { ctx } = this;
    const f = 293.66 * Math.pow(2, semis / 12);
    const dur = beats * BEAT;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.09, t + 0.07);
    out.gain.setTargetAtTime(0.07, t + 0.1, 0.2);
    out.gain.setTargetAtTime(0, t + dur * 0.92, 0.07);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f * 3;
    bp.Q.value = 1.4;
    bp.connect(out).connect(this.pipesBus);
    const end = t + dur + 0.5;
    for (const [detune, type] of [[-6, "sawtooth"], [6, "square"]]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = detune;
      const vib = ctx.createOscillator();
      vib.frequency.value = 5;
      const vg = ctx.createGain();
      vg.gain.value = 3;
      vib.connect(vg).connect(o.detune);
      const g = ctx.createGain();
      g.gain.value = type === "square" ? 0.25 : 0.5;
      o.connect(g).connect(bp);
      o.start(t);
      vib.start(t);
      o.stop(end);
      vib.stop(end);
    }
    const breath = ctx.createBufferSource();
    breath.buffer = this.thunderNoise;
    const bg = ctx.createGain();
    bg.gain.value = 0.05;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = f * 4;
    hp.Q.value = 1;
    breath.connect(hp).connect(bg).connect(bp);
    breath.start(t, Math.random() * 2);
    breath.stop(end);
  }

  clap(t, strength) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.thunderNoise;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(90, t + 3.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1.1 * strength, t + 0.03);
    g.gain.setTargetAtTime(0, t + 0.25, 1.4);
    src.connect(lp).connect(g).connect(this.thunderOut);
    src.start(t, Math.random() * 2);
    src.stop(t + 7);
  }

  /** Called every frame with target levels from the active scene (missing layers fall to zero). */
  update(levels) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const thunder = Math.max(0, Math.min(1, levels.thunder ?? 0));
    if (thunderClaps(this.levels.thunder, thunder)) this.clap(now + 0.02, thunder);
    this.levels.thunder = thunder;
    for (const name of LAYERS) {
      if (name === "thunder") continue;
      const v = Math.max(0, Math.min(1, levels[name] ?? 0));
      if (Math.abs(v - this.levels[name]) > 0.01) {
        this.levels[name] = v;
        this.gains[name].gain.setTargetAtTime(v * v, now, 0.6);
      }
    }
    if (this.levels.pipes > 0.05) {
      if (this.nextBeatTime < now) this.nextBeatTime = now + 0.05; // first beat, or back from a pause
      while (this.nextBeatTime < now + BEAT) {
        const i = this.beatIndex % BEATS;
        this.tabret(this.nextBeatTime, i % 4 === 0 ? 1 : 0.7);
        const note = BEAT_NOTES[i];
        if (note) this.pipe(this.nextBeatTime, note[0], note[1]);
        this.beatIndex = i + 1;
        this.nextBeatTime += BEAT;
      }
    } else {
      this.nextBeatTime = 0;
      this.beatIndex = 0;
    }
    if (this.levels.birds > 0.05 && now > this.nextChirp) {
      this.chirp(now + 0.05);
      this.nextChirp = now + 0.6 + Math.random() * (3 / this.levels.birds);
    }
    if (this.levels.fire > 0.05 && now > this.nextCrackle) {
      const c = this.crackle.gain;
      c.setValueAtTime(0.9 * Math.random(), now);
      c.setTargetAtTime(0, now + 0.01, 0.03);
      this.nextCrackle = now + Math.random() * 0.12;
    }
  }
}
