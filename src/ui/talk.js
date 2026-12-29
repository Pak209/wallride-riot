// Conversation box: a portrait, a name and one line at a time.
const DEZ = `<svg viewBox="0 0 64 64"><path fill="#19e3f2" d="M20 24h24v30H20z"/><path fill="#101726" d="M24 28h16v9H24zM24 41h5v4h-5zm11 0h5v4h-5z"/><path fill="none" stroke="#19e3f2" stroke-width="4" d="M25 24V9"/><path fill="none" stroke="#ffc029" stroke-width="3" d="M33 15q4-4 8 0M31 9q6-6 13 0"/></svg>`;
export class Talk {
  constructor(root) {
    this.root = root;
    root.innerHTML = `<div class="box"><div class="face"></div><div class="what"><b></b><p></p><nav></nav></div></div><button class="skip">Skip</button>`;
    this.face = root.querySelector(".face");
    this.name = root.querySelector("b");
    this.text = root.querySelector("p");
    this.nav = root.querySelector("nav");
    this.skipper = root.querySelector(".skip");
    root.onclick = (e) => {
      if (e.target === this.skipper) this.finish();
      else if (!e.target.closest("nav")) this.next();
    };
  }
  // `lines` are { name, text, image, tint, color }. `choices` belong to the
  // last line: [label, function]. Without them, `done` is called at the end.
  open(lines, done, choices = null) {
    Object.assign(this, { lines, done, choices, at: -1, live: true });
    this.skipper.hidden = !!choices || lines.length < 2;
    this.next();
  }
  next() {
    if (!this.live) return;
    if (this.at >= 0 && this.shown < this.full.length) return this.reveal();
    if (this.at + 1 >= this.lines.length)
      return this.choices ? undefined : this.finish();
    const q = this.lines[++this.at];
    this.full = q.text;
    this.shown = 0;
    this.root.style.setProperty("--c", q.color);
    this.name.textContent = q.name;
    this.text.textContent = "";
    this.nav.replaceChildren();
    if (q.image) {
      const img = document.createElement("img");
      img.src = q.image;
      img.alt = "";
      img.style.filter = q.tint || "none";
      this.face.replaceChildren(img);
    } else this.face.innerHTML = DEZ;
  }
  reveal() {
    this.shown = this.full.length;
    this.text.textContent = this.full;
    this.offer();
  }
  offer() {
    if (!this.choices || this.at < this.lines.length - 1) return;
    this.nav.replaceChildren(
      ...this.choices.map(([label, act], i) => {
        const b = document.createElement("button");
        b.textContent = label;
        if (!i) b.className = "go";
        b.onclick = () => {
          this.live = false;
          act();
        };
        return b;
      }),
    );
    this.nav.firstChild.focus();
  }
  pick(i) {
    const b = this.nav.children[i];
    if (b) b.click();
  }
  // Types the line out.
  tick(dt) {
    if (!this.live || this.shown >= this.full.length) return;
    this.shown = Math.min(this.full.length, this.shown + dt * 60);
    this.text.textContent = this.full.slice(0, this.shown | 0);
    if (this.shown >= this.full.length) this.offer();
  }
  finish() {
    if (!this.live || this.choices) return;
    this.live = false;
    this.done();
  }
}
