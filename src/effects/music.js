// The music: songs from tracks.js, each place with its own (rotation.js). Where a
// browser cannot read them, a plain score that is written here is played instead: a
// beat of sixteen steps to the bar over four chords. `notes` is that score and plays
// nothing, so that a test can read it.
import { clamp } from "../core/math.js";
import { Rotation } from "./rotation.js";
// Semitones above the key for each bar, and the chord over it.
const MINOR = [0, 3, 7, 10],
  MAJOR = [0, 4, 7, 11],
  SONGS = {
    town: {
      bpm: 92,
      bars: [
        [0, MINOR],
        [8, MAJOR],
        [3, MAJOR],
        [10, [0, 4, 7, 9]],
      ],
    },
    fight: {
      bpm: 132,
      bars: [
        [0, MINOR],
        [0, MINOR],
        [8, MAJOR],
        [10, [0, 4, 7, 9]],
      ],
    },
  };
const BASS = {
    town: { 0: 0, 6: 0, 10: 7, 14: 12 },
    fight: { 0: 0, 3: 0, 6: 12, 8: 0, 11: 0, 14: 10 },
  },
  LEAD = [0, 2, 1, 3, 2, 1, 3, 2], // which note of the chord, every other step
  PLUCK = { 2: 2, 5: 1, 8: 3, 12: 2, 15: 1 };
// Everything that begins on this step: [instrument, semitones, loudness].
// `heat`, 0 to 1, brings in the snare's ghosts, the open hats and the lead.
export function notes(song, step, heat = 0) {
  const s = step % 16,
    bar = Math.floor(step / 16) % 4,
    [root, chord] = SONGS[song].bars[bar],
    out = [];
  if (s === 0) for (const n of chord) out.push(["pad", root + n, 1]);
  const low = BASS[song][s];
  if (low != null) out.push(["bass", root + low, 1]);
  if (song === "town") {
    if (s === 0 || s === 10) out.push(["kick", 0, 0.6]);
    if (s === 4 || s === 12) out.push(["snare", 0, 0.35]);
    if (s % 2 === 0) out.push(["hat", 0, s % 4 ? 0.5 : 0.25]);
    if (PLUCK[s] != null && bar % 2 === 1)
      out.push(["pluck", root + chord[PLUCK[s]] + 12, 0.7]);
    return out;
  }
  if (s % 4 === 0 || (heat > 0.6 && s === 14)) out.push(["kick", 0, 1]);
  if (s === 4 || s === 12) out.push(["snare", 0, 1]);
  if (heat > 0.5 && (s === 7 || s === 15)) out.push(["snare", 0, 0.3]);
  if (s % 2 === 0 || heat > 0.3) out.push(["hat", 0, s % 4 === 2 ? 1 : 0.45]);
  if (heat > 0.35 && s % 2 === 0)
    out.push(["lead", root + chord[LEAD[s / 2]] + 12, clamp(heat, 0.4, 1)]);
  return out;
}
const LOUD = 1.1, // under the blows, over the wheels
  SONG = 0.42, // the same for the songs, which are mixed louder
  BLEND = 1.6, // seconds in which one song gives way to the next
  SOON = 9, // seconds before its end that the next one is got ready
  AHEAD = 0.14; // seconds that are written down before they are heard
// What the plain score has for each place.
const PLAIN = { menu: "town", town: "town", event: "town" };
export class Music {
  // `tracks`: the files by name.
  constructor(sound, tracks = {}) {
    this.sound = sound;
    this.tracks = tracks;
    this.turns = new Rotation();
    this.level = 1; // what the player wants: 0 is off
    this.place = "";
    this.key = 0; // semitones, one for every arena
    this.heat = 0;
    this.step = 0;
    this.at = 0;
    this.plain = false; // no song can be read here
    this.now = null; // the song that is heard: { name, from, gain, until }
    this.ready = null; // the one after it: { name, buffer }
  }
  // Once a picture. `place` is one of PLACES, or "" to fade out.
  tick(place, heat = 0, key = 0) {
    const c = this.sound.ctx;
    if (!c || c.state !== "running") return;
    if (!this.bus) {
      this.bus = c.createGain();
      this.bus.gain.value = 0;
      this.bus.connect(this.sound.master);
      // Songs also change on pages where no picture is drawn.
      setInterval(() => this.watch(), 400);
    }
    const now = c.currentTime;
    if (!this.level) place = "";
    if (place !== this.place) {
      if (this.now && this.ready) this.turns.back(this.place, this.now.name);
      this.place = place;
      this.key = key;
      this.heat = 0;
      this.step = 0;
      this.at = now + (place ? 0.25 : 0);
      this.fade(place ? 0.5 : 0.35);
      this.turn();
      if (place && !this.plain) this.begin(this.turns.next(place));
    }
    if (!place) return;
    this.heat += (heat - this.heat) * 0.02;
    if (this.plain) this.write(now);
  }
  // As loud as it should be now.
  turn(quick = 0.25) {
    const loud = this.plain ? LOUD : SONG;
    this.bus.gain.setTargetAtTime(
      this.place ? loud * this.level : 0,
      this.sound.ctx.currentTime,
      quick,
    );
  }
  // The song that is heard goes out within `long` seconds.
  fade(long) {
    const q = this.now,
      t = this.sound.ctx.currentTime;
    this.now = this.ready = null;
    if (!q) return;
    q.gain.gain.cancelScheduledValues(t);
    q.gain.gain.setTargetAtTime(0, t, long / 3);
    q.from.stop(t + long * 1.6);
  }
  // Reads a song. They are large when they are open, so only one waits at a time.
  async open(name) {
    const file = this.tracks[name];
    if (!file) throw new Error("No song " + name);
    return this.sound.ctx.decodeAudioData(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    );
  }
  async begin(name, blend = 0.3) {
    const place = this.place,
      mine = (this.asked = {});
    let buffer = this.ready?.name === name && this.ready.buffer;
    try {
      buffer ||= await this.open(name);
    } catch {
      this.plain = true;
      return this.turn();
    }
    // Somebody has gone on to another place while it was read.
    if (this.asked !== mine || this.place !== place) return;
    const c = this.sound.ctx,
      t = c.currentTime,
      from = c.createBufferSource(),
      gain = c.createGain();
    this.fade(blend);
    from.buffer = buffer;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(1, t + blend);
    from.connect(gain).connect(this.bus);
    from.start(t);
    this.now = { name, from, gain, until: t + buffer.duration };
  }
  // Gets the next song ready and lets it take over.
  watch() {
    const q = this.now;
    if (!q || !this.place) return;
    const left = q.until - this.sound.ctx.currentTime;
    if (left < SOON && !this.ready) {
      const ready = (this.ready = { name: this.turns.next(this.place, true) });
      this.open(ready.name).then(
        (b) => (ready.buffer = b),
        () => (this.ready = null),
      );
    }
    if (left < BLEND && this.ready?.buffer) this.begin(this.ready.name, BLEND);
  }
  // The plain score, a little ahead of what is heard.
  write(now) {
    const song = PLAIN[this.place] || "fight";
    // After a pause or a hidden page it goes on from now, not all at once.
    if (this.at < now - 0.2) this.at = now + 0.05;
    const long = 15 / SONGS[song].bpm;
    while (this.at < now + AHEAD) {
      for (const n of notes(song, this.step, this.heat))
        this.play(...n, this.at + (this.step % 2) * long * 0.12, long);
      this.step++;
      this.at += long;
    }
  }
  setLevel(v) {
    this.level = v;
    if (this.bus) this.turn(0.1);
  }
  // A few notes of its own when it is over: up for a win, down for a loss.
  ending(won) {
    if (!this.level || !this.sound.ctx) return;
    const t = this.sound.ctx.currentTime + 0.12,
      tune = won ? [0, 7, 12, 15, 19, 24] : [12, 10, 7, 3, 0];
    tune.forEach((n, i) => {
      const last = i === tune.length - 1,
        at = t + i * (won ? 0.11 : 0.2);
      this.voice("sawtooth", n + 12, at, last ? 1.4 : 0.22, 0.24, 2600);
      this.voice("square", n, at, last ? 1.4 : 0.22, 0.12, 1400);
    });
    if (won)
      for (const n of [0, 7, 12, 16])
        this.voice("sawtooth", n, t + 0.55, 1.8, 0.1, 1800);
  }
  voice(type, n, at, long, vol, cut, out = this.sound.master) {
    const c = this.sound.ctx,
      o = c.createOscillator(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    o.type = type;
    o.frequency.value = 110 * 2 ** ((n + this.key) / 12);
    f.type = "lowpass";
    f.frequency.setValueAtTime(cut, at);
    f.frequency.exponentialRampToValueAtTime(cut * 0.35, at + long);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(f).connect(g).connect(out);
    o.start(at);
    o.stop(at + long + 0.02);
  }
  noise(at, long, vol, type, freq) {
    const c = this.sound.ctx,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.sound.noise;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    s.connect(f).connect(g).connect(this.bus);
    s.start(at, (at * 7) % 0.5);
    s.stop(at + long + 0.01);
  }
  play(what, n, vol, at, long) {
    const b = this.bus;
    if (what === "pad") this.voice("sawtooth", n, at, long * 15, 0.035, 900, b);
    else if (what === "bass")
      this.voice("sawtooth", n - 12, at, long * 1.9, 0.3 * vol, 520, b);
    else if (what === "pluck")
      this.voice("triangle", n, at, long * 3, 0.16 * vol, 3000, b);
    else if (what === "lead")
      this.voice("square", n, at, long * 1.5, 0.07 * vol, 2400, b);
    else if (what === "hat") this.noise(at, 0.04, 0.1 * vol, "highpass", 8000);
    else if (what === "snare")
      this.noise(at, 0.15, 0.3 * vol, "bandpass", 1900);
    else {
      const c = this.sound.ctx,
        o = c.createOscillator(),
        g = c.createGain();
      o.frequency.setValueAtTime(150, at);
      o.frequency.exponentialRampToValueAtTime(44, at + 0.11);
      g.gain.setValueAtTime(0.75 * vol, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
      o.connect(g).connect(b);
      o.start(at);
      o.stop(at + 0.26);
    }
  }
}
