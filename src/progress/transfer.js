// A save as a line of text, to carry it to another device by chat or mail. No DOM.
//   KC1z.<text>.<check>   packed; KC1p where the browser cannot pack
import { clean } from "./save.js";

const MOST = 400000; // letters; a full save takes a few thousand
const sum = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36);
};
const toText = (bytes) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
};
const toBytes = (text) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
// Through a stream that packs or unpacks. Stops at `most` bytes: a short text can
// be made to unpack to more than a phone holds.
async function through(bytes, stream, most = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(),
    parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > most) {
      reader.cancel();
      throw Error("too much");
    }
    parts.push(value);
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const p of parts) (all.set(p, at), (at += p.length));
  return all;
}
export async function packSave(
  s,
  packs = typeof CompressionStream === "function",
) {
  const plain = new TextEncoder().encode(JSON.stringify(s)),
    text = toText(
      packs
        ? await through(plain, new CompressionStream("deflate-raw"))
        : plain,
    );
  return (packs ? "KC1z." : "KC1p.") + text + "." + sum(text);
}
// The save in a text, made safe, or null if it is none or was cut short.
export async function unpackSave(text) {
  const all = String(text).replace(/\s/g, "");
  if (all.length > MOST) return null;
  const [, kind, body, check] =
    all.match(/^KC1([zp])\.([\w-]+)\.([0-9a-z]+)$/) || [];
  if (!body || sum(body) !== check) return null;
  try {
    const bytes = toBytes(body),
      raw = JSON.parse(
        new TextDecoder().decode(
          kind === "z"
            ? await through(
                bytes,
                new DecompressionStream("deflate-raw"),
                MOST * 4,
              )
            : bytes,
        ),
      );
    return raw && Array.isArray(raw.avatars) ? clean(raw) : null;
  } catch {
    return null;
  }
}
