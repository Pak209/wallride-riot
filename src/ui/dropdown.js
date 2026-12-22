// Dropdowns in the game's own style. The browser draws the list of a <select>
// in the system's look and pages cannot restyle it, so the <select> stays on
// the page to hold the value, and a button and a list are drawn in its place.
let shown = null, // the dropdown that is open, one at a time
  count = 0;
const el = (tag, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export const closeDropdown = () => shown && shown.close();
// The open list, for screens that rebuild themselves under it.
// `at` is the choice the player has reached.
export const openDropdown = () =>
  shown && { key: shown.select.dataset.set, at: shown.at() };

// `about(option)` may give { note, image, color } for each choice. `anchor` is
// the box the list lines up with; it opens the list too.
export function dropdown(select, { about = () => ({}), anchor, label } = {}) {
  const button = el("button", "drop"),
    text = el("b"),
    id = "drop" + ++count;
  let list = null,
    at = 0,
    typed = "",
    typedAt = 0,
    top = 0,
    left = 0; // where the button was when the list was placed
  button.type = "button";
  button.append(text, el("u"));
  for (const [k, v] of [
    ["role", "combobox"],
    ["aria-haspopup", "listbox"],
    ["aria-expanded", "false"],
    ["aria-label", label || select.getAttribute("aria-label") || ""],
  ])
    button.setAttribute(k, v);
  select.classList.add("native");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");
  select.before(button);
  // Also after code has set the value, which raises no event.
  const sync = () => {
    text.textContent = select.options[select.selectedIndex]?.text || "";
    button.disabled = select.disabled;
  };
  select.addEventListener("change", sync);

  const mark = (i, scroll = true) => {
    const n = list.children.length;
    list.children[at]?.classList.remove("on");
    at = (i + n) % n;
    const o = list.children[at];
    o.classList.add("on");
    button.setAttribute("aria-activedescendant", o.id);
    if (scroll) o.scrollIntoView({ block: "nearest" });
  };
  const place = () => {
    const r = (anchor || button).getBoundingClientRect(),
      gap = 6,
      below = innerHeight - r.bottom - gap * 2,
      above = r.top - gap * 2,
      tall = list.scrollHeight + 8,
      up = tall > below && above > below;
    list.style.minWidth = r.width + "px";
    list.style.maxHeight = Math.max(90, up ? above : below) + "px";
    list.style.left =
      Math.max(8, Math.min(r.left, innerWidth - list.offsetWidth - 12)) + "px";
    list.style.top = up ? "auto" : r.bottom + gap + "px";
    list.style.bottom = up ? innerHeight - r.top + gap + "px" : "auto";
    top = r.top;
    left = r.left;
  };
  // The label or box around the button works like the button.
  const own = (e) =>
    button.contains(e.target) ||
    button.closest("label")?.contains(e.target) ||
    anchor?.contains(e.target);
  const away = (e) => own(e) || list.contains(e.target) || close();
  // Keeps the keyboard on the button. Losing it would close the list, and the
  // click that follows would open it again.
  const hold = (e) => own(e) && e.preventDefault();
  // Closes when the page has moved the button away from its list.
  const slid = (e) => {
    if (list.contains(e.target)) return;
    const r = (anchor || button).getBoundingClientRect();
    if (Math.abs(r.top - top) + Math.abs(r.left - left) > 2) close();
  };
  // `from` reopens a list that was rebuilt under the player.
  function open(from = -1) {
    if (list || button.disabled) return;
    closeDropdown();
    typed = "";
    list = el("div", "droplist" + (button.closest("#lobby") ? " flat" : ""));
    list.id = id;
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", button.getAttribute("aria-label"));
    [...select.options].forEach((q, i) => {
      const o = el("div", "opt"),
        { note, image, color } = about(q),
        words = el("div");
      o.id = id + "-" + i;
      o.setAttribute("role", "option");
      o.setAttribute("aria-selected", i === select.selectedIndex);
      if (color) o.style.setProperty("--c", color);
      if (image) {
        const pic = el("img");
        pic.src = image;
        pic.alt = "";
        o.append(pic);
      }
      words.append(el("b", "", q.text));
      if (note) words.append(el("em", "", note));
      o.append(words);
      if (from < 0) o.style.animationDelay = i * 25 + "ms";
      else o.style.animation = "none";
      o.onpointermove = () => i !== at && mark(i, false);
      o.onclick = () => choose(i);
      list.append(o);
    });
    // The button keeps the keyboard while the list is used by mouse.
    list.onmousedown = (e) => e.preventDefault();
    document.body.append(list);
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-controls", id);
    // Safari does not focus a clicked button. Bringing it into view comes
    // first, or the scroll would leave the list behind.
    if (from < 0) button.scrollIntoView({ block: "nearest" });
    button.focus({ preventScroll: true });
    place();
    mark(from < 0 ? Math.max(0, select.selectedIndex) : from);
    shown = { select, close, at: () => at };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("mousedown", hold, true);
    document.addEventListener("scroll", slid, true);
    addEventListener("resize", close);
  }
  function close() {
    if (!list) return;
    list.remove();
    list = shown = null;
    button.setAttribute("aria-expanded", "false");
    button.removeAttribute("aria-activedescendant");
    button.removeAttribute("aria-controls");
    document.removeEventListener("pointerdown", away, true);
    document.removeEventListener("mousedown", hold, true);
    document.removeEventListener("scroll", slid, true);
    removeEventListener("resize", close);
  }
  function choose(i) {
    close();
    if (i === select.selectedIndex) return;
    select.selectedIndex = i;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  // Jumps to the next choice that starts with what was typed.
  function type(c) {
    const now = performance.now();
    typed = now - typedAt > 700 ? c : typed + c;
    typedAt = now;
    const names = [...select.options].map((o) => o.text.toLowerCase()),
      again = [...typed].every((l) => l === c), // the same letter steps on
      word = again ? c : typed,
      from = again ? at + 1 : at;
    for (let k = 0; k < names.length; k++) {
      const i = (from + k) % names.length;
      if (names[i].startsWith(word)) return mark(i);
    }
  }
  const toggle = () => (list ? close() : open());
  button.onclick = toggle;
  if (anchor)
    anchor.addEventListener("click", (e) => {
      if (!button.contains(e.target) && e.target !== select) toggle();
    });
  button.onblur = close;
  button.onkeydown = (e) => {
    const k = e.key;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!list) {
      const letter = k.length === 1 && k !== " ";
      if (!letter && !["ArrowDown", "ArrowUp", "Home", "End"].includes(k))
        return;
      open();
      if (!list) return;
      if (letter) type(k.toLowerCase());
      if (k === "Home") mark(0);
      if (k === "End") mark(select.options.length - 1);
    } else if (k === "ArrowDown") mark(at + 1);
    else if (k === "ArrowUp") mark(at - 1);
    else if (k === "Home") mark(0);
    else if (k === "End") mark(select.options.length - 1);
    else if (k === "Enter" || k === " ") choose(at);
    else if (k === "Escape") close();
    else if (k === "Tab") return choose(at);
    else if (k.length === 1) type(k.toLowerCase());
    else return;
    // Escape must not also leave the pause screen.
    e.preventDefault();
    e.stopPropagation();
    if (k === " ") spaced = true;
  };
  // A space that chose something must not press the button again on its way up.
  let spaced = false;
  button.onkeyup = (e) => {
    if (e.key === " " && spaced) e.preventDefault();
    spaced = false;
  };
  sync();
  return { sync, open, button };
}
