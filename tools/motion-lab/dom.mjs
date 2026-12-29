// As much of a browser as the game's modules want in Node: canvases nobody
// looks at and pictures that load at once.
const pen = new Proxy({}, { get: () => () => pen, set: () => true });
class Picture {
  width = 1;
  height = 1;
  addEventListener(type, fn) {
    if (type === "load") this.done = fn;
  }
  removeEventListener() {}
  set src(v) {
    queueMicrotask(() => (this.done || this.onload)?.call(this));
  }
}
export function fakeDom() {
  globalThis.self ??= globalThis;
  globalThis.Image ??= Picture;
  globalThis.document ??= {
    createElement: () => ({ width: 1, height: 1, getContext: () => pen }),
    createElementNS: (ns, n) =>
      n === "img"
        ? new Picture()
        : { width: 1, height: 1, style: {}, getContext: () => pen },
  };
}
