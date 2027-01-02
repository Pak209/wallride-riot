// What somebody may be called where others can read it: letters that can be seen,
// and no word one would not want a child to read. A filter of words catches the
// plain cases only; the town can hide and report the rest. The lists are turned by
// thirteen letters, so nobody has to read them here. No DOM.
const turned = (s) =>
  s
    .replace(/[a-z]/g, (c) =>
      String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97),
    )
    .split(" ");
// Not allowed in any place, and as a word of its own only (others contain them).
const ANYWHERE = turned(
    "shpx fuvg phag avttre avttn snttbg ovgpu juber fyhg cravf intvan qvyqb cbea oybjwbo unaqwbo crqbcuvy cnrqbcuvy encvfg uvgyre anmv wvmm jnax gjng xvxr tbbx puvax jrgonpx genaal ergneq obyybpx nefrubyr nffubyr qvpxurnq pbpxfhpx zbgures fpuynzcr uherafbua sbgmr jvpufre nefpuybpu svpxra chgn zvreqn craqrwb pnoeba znevpba chgnva fnybcr pbaaneq raphyr",
  ),
  ALONE = new Set(
    turned(
      "nff nefr pbpx qvpx phz gvg gvgf snt pbba fcvp qlxr cnxv encr encrq encre nany nahf frk frkl obbo obbof ubr xxx ff uu vfvf fhvpvqr xlf zreqr wbqre",
    ),
  ),
  // Who speaks for the game.
  OURS = new Set([
    "admin",
    "administrator",
    "moderator",
    "mod",
    "system",
    "server",
    "support",
    "staff",
    "developer",
  ]),
  LIKE = {
    0: "o",
    1: "i",
    3: "e",
    4: "a",
    5: "s",
    7: "t",
    8: "b",
    9: "g",
    "!": "i",
    а: "a",
    е: "e",
    о: "o",
    р: "p",
    с: "c",
    у: "y",
    х: "x",
    к: "k",
    і: "i",
    α: "a",
    ε: "e",
    ο: "o",
    ι: "i",
    κ: "k",
    ν: "v",
    ρ: "p",
    τ: "t",
    υ: "u",
    χ: "x",
  };
// As it reads: no accents, figures and foreign letters as what they look like.
const plain = (s) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/./gu, (c) => LIKE[c] ?? c);
const once = (s) => s.replace(/(.)\1+/g, "$1");
export function decent(name) {
  // "FatCat" is two words.
  const split = plain(name.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")),
    words = [...split.split(/[^a-z]+/), ...plain(name).split(/[^a-z]+/)],
    letters = plain(name).replace(/[^a-z]/g, "");
  return !(
    ANYWHERE.some(
      (w) => letters.includes(w) || once(letters).includes(once(w)),
    ) ||
    words.some((w) => ALONE.has(w) || OURS.has(w)) ||
    // One letter at a time: "a s s".
    (words.every((w) => w.length < 2) && ALONE.has(letters))
  );
}
export const cleanName = (s) => {
  const name = String(s ?? "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} _.!-]|[\u115f\u1160\u3164\uffa0]/gu, "")
    .replace(/ +/g, " ")
    .trim()
    .slice(0, 14)
    .trim();
  return name && decent(name) ? name : "Skater";
};
