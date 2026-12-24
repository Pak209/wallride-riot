// Readable tables from the rows of measure.js.
import { METERS } from "./measure.js";
const NAMES = ["Kiri", "Bo", "Juno", "Vale"],
  left = (v, n) => String(v).slice(0, n).padEnd(n),
  right = (v, n) => String(v).padStart(n),
  round = (v) =>
    Math.abs(v) >= 100
      ? v.toFixed(0)
      : Math.abs(v) >= 10
        ? v.toFixed(1)
        : v.toFixed(2),
  mid = (l) => {
    const s = l.map((r) => r.v).sort((a, b) => a - b);
    return s.length ? s[(s.length - 1) >> 1] : 0;
  },
  worst = (l) => l.reduce((a, b) => (b.bad > a.bad ? b : a)),
  limit = (m) => {
    const [, unit, l] = METERS[m];
    return (l < 0 ? ">= " + -l : "<= " + l) + (unit ? " " + unit : "");
  },
  of = (rows, m) => rows.filter((r) => r.m === m),
  share = (l) =>
    l.length
      ? Math.round((l.filter((r) => r.ok).length / l.length) * 100)
      : null;
export function summary(rows) {
  const out = [
    left("measure", 13) +
      left("what", 58) +
      left("limit", 14) +
      right("n", 5) +
      right("pass", 6) +
      right("middle", 9) +
      right("worst", 9) +
      "   pass % of " +
      NAMES.join(" / "),
  ];
  for (const m in METERS) {
    const l = of(rows, m);
    if (!l.length) continue;
    out.push(
      left(m, 13) +
        left(METERS[m][0], 58) +
        left(limit(m), 14) +
        right(l.length, 5) +
        right(share(l) + "%", 6) +
        right(round(mid(l)), 9) +
        right(round(worst(l).v), 9) +
        "   " +
        NAMES.map((_, i) => share(l.filter((r) => r.who === i)) ?? "-").join(
          " / ",
        ),
    );
  }
  return out.join("\n");
}
const line = (r) =>
  "  " +
  right(round(r.v), 8) +
  "  " +
  left(r.name, 17) +
  left(NAMES[r.who] ?? "", 5) +
  right(r.at == null ? "" : (r.at < 0 ? "" : "+") + r.at.toFixed(2) + " s", 9) +
  (r.hz === 60 ? "" : "  " + r.hz + " Hz") +
  (r.note ? "  " + r.note : "");
// The worst of each measure, one line for each scenario.
export function offenders(rows, n = 10) {
  const out = [];
  for (const m in METERS) {
    const l = of(rows, m).filter((r) => !r.ok);
    if (!l.length) continue;
    l.sort((a, b) => b.bad - a.bad);
    const seen = new Set(),
      top = l.filter((r) => !seen.has(r.name) && seen.add(r.name));
    out.push(
      "",
      m + ": " + METERS[m][0] + ", " + limit(m) + ". " + l.length + " fail",
      ...top.slice(0, n).map(line),
    );
  }
  return out.join("\n");
}
// How many measures fail in each scenario, and which.
export function byScenario(rows) {
  const at = new Map();
  for (const r of rows) {
    if (r.hz === 144 || r.hz === 30) continue;
    const e =
      at.get(r.name) || at.set(r.name, { n: 0, bad: new Map() }).get(r.name);
    e.n++;
    if (!r.ok) e.bad.set(r.m, (e.bad.get(r.m) || 0) + 1);
  }
  return [...at]
    .map(([name, e]) => ({
      name,
      n: e.n,
      f: [...e.bad.values()].reduce((a, b) => a + b, 0),
      bad: [...e.bad].sort((a, b) => b[1] - a[1]),
    }))
    .sort((a, b) => b.f / b.n - a.f / a.n)
    .map(
      (e) =>
        left(e.name, 18) +
        right(Math.round((1 - e.f / e.n) * 100) + "% pass", 10) +
        "   " +
        e.bad.map(([m, n]) => m + (n > 1 ? " x" + n : "")).join(", "),
    )
    .join("\n");
}
// Each blow by itself, the middle over all skaters and speeds. With the rows of
// an earlier run in front of them.
export function byBlow(rows, before) {
  const read = (rows) => {
    const at = new Map();
    for (const r of rows) {
      const id = /^\w+( charged)?/.exec(r.note || "");
      if (!["reach", "speed", "done", "turn", "spread"].includes(r.m) || !id)
        continue;
      const e = at.get(id[0]) || at.set(id[0], {}).get(id[0]),
        add = (k, v) => (e[k] ??= []).push({ v });
      add(r.m, r.v);
      const s = /of ([\d.]+) m\/s, (.*), peak (-?\d+) ms/.exec(r.note);
      if (s) (add("top", +s[1]), add("peak", +s[3]), (e.end = s[2]));
    }
    return at;
  };
  const now = read(rows),
    was = before && read(before),
    cols = [
      ["reach", "gap cm", 0],
      ["speed", "speed share", 2],
      ["top", "top m/s", 0],
      ["peak", "peak ms", 0],
      ["done", "way done", 2],
      ["turn", "trunk deg", 0],
      ["spread", "spread ms", 0],
    ],
    wide = was ? 15 : 12,
    cell = (e, k, d) => (e?.[k] ? mid(e[k]).toFixed(d) : "-");
  return [
    left("blow", 16) +
      left("with", 15) +
      cols.map(([, t]) => right(t, wide)).join(""),
    ...[...now].map(
      ([id, e]) =>
        left(id, 16) +
        left(e.end || "", 15) +
        cols
          .map(([k, , d]) =>
            right(
              was
                ? cell(was.get(id), k, d) + " > " + cell(e, k, d)
                : cell(e, k, d),
              wide,
            ),
          )
          .join(""),
    ),
  ].join("\n");
}
// Before and after, of the takes that are in both: a short run must not be held
// against all of the old one.
export function compare(a, b) {
  const take = (r) => [r.name, r.who, r.hz].join(),
    in1 = new Set(a.map(take)),
    in2 = new Set(b.map(take)),
    n = a.length;
  a = a.filter((r) => in2.has(take(r)));
  b = b.filter((r) => in1.has(take(r)));
  const out = [
    ...(a.length < n
      ? [
          "Only the takes that are in both: " + new Set(b.map(take)).size + ".",
          "",
        ]
      : []),
    left("measure", 13) +
      left("what", 58) +
      right("pass", 14) +
      right("middle", 18) +
      right("worst", 18),
  ];
  const arrow = (x, y) => x + " > " + y;
  for (const m in METERS) {
    const x = of(a, m),
      y = of(b, m);
    if (!x.length || !y.length) continue;
    out.push(
      left(m, 13) +
        left(METERS[m][0], 58) +
        right(arrow(share(x) + "%", share(y) + "%"), 14) +
        right(arrow(round(mid(x)), round(mid(y))), 18) +
        right(arrow(round(worst(x).v), round(worst(y).v)), 18),
    );
  }
  if (of(b, "reach").length) out.push("", byBlow(b, a));
  const key = (r) => [r.name, r.who, r.hz, r.m].join(),
    was = new Map(a.map((r) => [key(r), r])),
    lost = b
      .filter((r) => !r.ok && was.get(key(r))?.ok)
      .sort((p, q) => q.bad - p.bad);
  out.push(
    "",
    lost.length +
      " that passed before and fail now" +
      (lost.length ? ":" : "."),
  );
  for (const r of lost.slice(0, 40))
    out.push(left(r.m, 13) + line(r) + "   was " + round(was.get(key(r)).v));
  return out.join("\n");
}
