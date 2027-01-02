// Which key, button or place on the glass does what, where the player has changed
// it. The rest of the game knows only the keys it comes with: what is pressed is
// turned into those here. No DOM.
// Each thing to do with its key and its button on a controller.
export const DOINGS = {
  light: ["KeyZ", 2],
  heavy: ["KeyX", 3],
  jump: ["Space", 0],
  boost: ["ShiftLeft", 7],
  dodge: ["KeyC", 1],
  guard: ["KeyF", 6],
  parry: [null, 4], // on keys the guard parries
  gear: ["KeyE", 5],
  special: ["KeyR", 10],
  spin: ["KeyQ", 12],
  lock: ["Tab", 11],
  auto: ["KeyT", null], // a controller holds down the lock
  swap: ["KeyV", 13],
  trick: ["KeyB", null], // and has its guard for this in the air
  drop: ["KeyG", null],
  call: ["KeyH", null],
  weapon: ["Digit2", 14],
  item: ["Digit4", 15],
  up: ["KeyW", null],
  left: ["KeyA", null],
  down: ["KeyS", null],
  right: ["KeyD", null],
};
// Buttons on the glass that may trade places; `auto` goes wherever `lock` is.
export const PLACES = [
  "attack",
  "jump",
  "dash",
  "guard",
  "special",
  "gear",
  "lock",
];
const AT = { keys: 0, pad: 1 };
const FIXED = ["Escape", "Enter", "KeyM"]; // these are the menus'
export const newBinds = () => ({ keys: {}, pad: {}, glass: {} });
// What `act` is on now, and what it comes with.
export const usual = (kind, act) => DOINGS[act]?.[AT[kind]] ?? null;
export const boundTo = (b, kind, act) => b[kind][act] ?? usual(kind, act);
// Every act of a kind that can be changed.
export const actsOf = (kind) =>
  Object.keys(DOINGS).filter((a) => usual(kind, a) !== null);
const usable = (kind, code) =>
  kind === "pad"
    ? Number.isInteger(code) &&
      code >= 0 &&
      code < 16 &&
      code !== 8 &&
      code !== 9
    : typeof code === "string" &&
      /^\w{2,20}$/.test(code) &&
      !FIXED.includes(code);
// Puts `act` on `code`. Whatever was there takes its old place, so that nothing is
// ever left without one. False for a key that belongs to the menus.
export function bind(b, kind, act, code) {
  if (!usable(kind, code) || usual(kind, act) === null) return false;
  const was = boundTo(b, kind, act),
    other = actsOf(kind).find((a) => a !== act && boundTo(b, kind, a) === code);
  put(b, kind, act, code);
  if (other) put(b, kind, other, was);
  return true;
}
function put(b, kind, act, code) {
  if (code === usual(kind, act)) delete b[kind][act];
  else b[kind][act] = code;
}
// Two buttons on the glass trade places.
export function trade(b, one, two) {
  if (!PLACES.includes(one) || !PLACES.includes(two)) return false;
  const at = (id) => b.glass[id] || id,
    [p, q] = [at(one), at(two)];
  for (const [id, to] of [
    [one, q],
    [two, p],
  ])
    if (to === id) delete b.glass[id];
    else b.glass[id] = to;
  return true;
}
// What a pressed key means to the game: null for one that does nothing any more.
export function keyFor(b, code) {
  const acts = actsOf("keys"),
    act = acts.find((a) => boundTo(b, "keys", a) === code);
  if (act) return usual("keys", act);
  return acts.some((a) => usual("keys", a) === code) ? null : code;
}
// A controller with its buttons in the places that the game expects.
const NONE = { pressed: false, value: 0 };
export function padFor(b, g) {
  if (!Object.keys(b.pad).length) return g;
  const buttons = Array.from(g.buttons);
  for (const act of actsOf("pad"))
    buttons[usual("pad", act)] = g.buttons[boundTo(b, "pad", act)] || NONE;
  return {
    connected: g.connected,
    mapping: g.mapping,
    axes: g.axes,
    buttons,
    vibrationActuator: g.vibrationActuator,
  };
}
// Binds as they come from the disk: only what makes sense, and nothing twice.
export function cleanBinds(raw) {
  const b = newBinds();
  if (!raw || typeof raw !== "object") return b;
  for (const kind of ["keys", "pad"]) {
    const acts = actsOf(kind),
      codes = acts.map((a) => raw[kind]?.[a] ?? usual(kind, a));
    // All of them or none: one that is missing would leave another without a key.
    if (
      new Set(codes).size === codes.length &&
      codes.every((c) => usable(kind, c))
    )
      acts.forEach((a, i) => put(b, kind, a, codes[i]));
  }
  const to = PLACES.map((id) => raw.glass?.[id] ?? id);
  if (new Set(to).size === PLACES.length && to.every((q) => PLACES.includes(q)))
    PLACES.forEach((id, i) => to[i] !== id && (b.glass[id] = to[i]));
  return b;
}
const WORDS = {
  ShiftLeft: "Shift",
  ShiftRight: "Right Shift",
  ControlLeft: "Ctrl",
  ControlRight: "Right Ctrl",
  AltLeft: "Alt",
  AltRight: "Right Alt",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  CapsLock: "Caps",
};
const PADS = [
  ...["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "Select", "Start"],
  ...["Click L stick", "Click R stick", "D-pad up", "D-pad down"],
  ...["D-pad left", "D-pad right"],
];
export const keyWord = (code) =>
  WORDS[code] || code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Pad ");
export const padWord = (i) => PADS[i] || "Button " + i;
// The names of the controls that are somewhere else now: { act: [key, button] },
// undefined where nothing changed. For src/ui/keys.js.
export function namesOf(b) {
  const out = {},
    set = (k, i, name) => ((out[k] ||= [])[i] = name);
  for (const act in b.keys) set(act, 0, keyWord(b.keys[act]));
  for (const act in b.pad) set(act, 1, padWord(b.pad[act]));
  if (out.guard?.[0]) set("parry", 0, out.guard[0]);
  if (out.call?.[0]) set("again", 0, out.call[0]);
  if (out.guard?.[1]) set("trick", 1, out.guard[1] + " in the air");
  if (out.lock?.[1])
    set("auto", 1, "Hold " + out.lock[1].replace("Click ", ""));
  const ways = ["up", "left", "down", "right"];
  if (ways.some((w) => b.keys[w]))
    set("move", 0, ways.map((w) => keyWord(boundTo(b, "keys", w))).join(" "));
  return out;
}
