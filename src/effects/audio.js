// Synthesised sound: every blow and wheel is made here. Only the songs are files.
import { clamp, min } from "../core/math.js";
export class Sound {
  start() {
    if (this.ctx) return this.ctx.resume();
    const c = (this.ctx = new AudioContext());
    this.out = c.createDynamicsCompressor();
    this.master = c.createGain();
    this.master.gain.value = 0.55;
    this.out.connect(this.master).connect(c.destination);
    const len = c.sampleRate,
      b = (this.noise = c.createBuffer(1, len, len)),
      d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.roll = this.loop("bandpass", 500, 0.8);
    this.scrape = this.loop("highpass", 2600, 1);
    this.wind = this.loop("lowpass", 700, 0.4);
    return c.resume();
  }
  // While the page is hidden nothing is heard.
  hush(on) {
    if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume();
  }
  loop(type, f, q) {
    const c = this.ctx,
      s = c.createBufferSource(),
      n = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.noise;
    s.loop = true;
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    g.gain.value = 0;
    s.connect(n).connect(g).connect(this.out);
    s.start();
    return { n, g };
  }
  // Wheels, scraping and wind follow what the player is doing.
  ride(p, on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      v = on ? clamp(p.speed / 26, 0, 1.2) : 0,
      contact = p.mode !== "air";
    this.roll.n.frequency.setTargetAtTime(220 + v * 900, t, 0.05);
    this.roll.g.gain.setTargetAtTime(
      contact && p.mode !== "grind" ? v * 0.13 : 0,
      t,
      0.04,
    );
    this.scrape.g.gain.setTargetAtTime(
      on && (p.mode === "grind" || p.sliding) ? 0.075 : 0,
      t,
      0.03,
    );
    this.wind.n.frequency.setTargetAtTime(300 + v * 900, t, 0.08);
    this.wind.g.gain.setTargetAtTime(v * v * 0.15, t, 0.08);
  }
  tone(f, to, len, vol = 0.12, type = "sine", delay = 0) {
    if (!this.ctx) return;
    const c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  hiss(f, len, vol, type = "bandpass", to = f) {
    if (!this.ctx) return;
    const c = this.ctx,
      s = c.createBufferSource(),
      n = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime;
    s.buffer = this.noise;
    n.type = type;
    n.frequency.setValueAtTime(f, t);
    n.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(n).connect(g).connect(this.out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + len);
  }
  hit(k) {
    this.hiss(1800 - k * 500, 0.07 + k * 0.05, 0.35 + k * 0.2, "lowpass", 300);
    this.tone(190 - k * 50, 42, 0.12 + k * 0.14, 0.4 + k * 0.25, "triangle");
    if (k > 0.8) this.tone(70, 28, 0.35, 0.5);
  }
}
