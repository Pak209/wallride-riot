// Conversation box: a portrait, a name and one line at a time.
export class Talk {
  constructor(root) {
    this.root = root;
    root.innerHTML = `<div class="card" hidden></div><div class="box"><div class="face"></div><div class="what"><b></b><p></p><nav></nav></div></div><button class="skip">Skip</button>`;
    this.card = root.querySelector(".card");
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
  // `lines` are { name, text, image, tint, color }, and may have a `card` to show
  // above the words, a `place`, a picture behind it all, and `on`, called when the
  // line comes up. `choices` belong to
  // the last line: [label, function]. Without them, `done` is called at the end.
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
    const img = document.createElement("img");
    this.face.hidden = !q.image;
    if (q.image) img.src = q.image;
    img.alt = "";
    img.style.filter = q.tint || "none";
    this.face.replaceChildren(img);
    if (this.card.firstChild !== (q.card || null)) {
      this.card.replaceChildren(...(q.card ? [q.card] : []));
      this.card.hidden = !q.card;
    }
    this.root.style.backgroundImage = q.place ? `url(${q.place})` : "";
    this.root.classList.toggle("place", !!q.place);
    q.on?.();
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
