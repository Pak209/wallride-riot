// Dez on the radio in the first fight: one thing at a time, until it is done.
// Only what a fight needs; the whole course waits in the training hall. No DOM.
export const STEPS = [
  {
    id: "skate",
    say: { glass: "Left thumb: skate at them", keys: "{move}: skate at them" },
    need: 14, // metres
  },
  {
    id: "hit",
    say: { glass: "Get close and tap Attack", keys: "Get close: {light}" },
    need: 3, // blows
  },
  {
    id: "launch",
    say: {
      glass: "Hold Guard, slide to Attack: up they go",
      keys: "Hold {guard} and press {heavy}: up they go",
    },
    need: 1,
  },
  {
    id: "wall",
    say: {
      glass: "Skate along a wall and hold Jump",
      keys: "Skate along a wall and hold {jump}",
    },
    need: 0.35, // seconds on it
  },
];
export class Coach {
  // `can`: the moves the skater has; what they have not got is left out.
  constructor(can = {}) {
    this.steps = STEPS.filter((s) => s.id !== "launch" || can.launch);
    this.at = 0;
    this.n = 0;
    this.new = true; // a step has begun that nobody has been told about
  }
  get step() {
    return this.steps[this.at] || null;
  }
  add(n) {
    this.n += n;
    if (this.n < this.step.need) return;
    this.at++;
    this.n = 0;
    this.new = true;
  }
  event({ type, a, data }, me) {
    if (!this.step || a !== me || (type !== "hit" && type !== "ko")) return;
    if (this.step.id === "hit") this.add(1);
    else if (this.step.id === "launch" && data?.id === "upper") this.add(1);
  }
  tick(me, dt) {
    const s = this.step;
    if (!s) return;
    if (s.id === "skate") this.add(me.speed * dt);
    else if (s.id === "wall" && me.mode === "wall") this.add(dt);
  }
  // The line for the screen. `key` names a control.
  line(glass, key) {
    const s = this.step;
    return s
      ? s.say[glass ? "glass" : "keys"].replace(/\{(\w+)\}/g, (_, k) => key(k))
      : "";
  }
}
