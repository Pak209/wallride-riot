// The motion lab: films and measures every motion of the skaters on an empty
// stage, for any checkout. Without a command it says how to use it.
import { chromium } from "playwright";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { bundle } from "./motion-lab/bundle.mjs";
import {
  summary,
  offenders,
  byBlow,
  byScenario,
  compare,
} from "./motion-lab/table.js";
const launch = createRequire(import.meta.url)("../test/browser.cjs");
const HELP = `Films and measures how the skaters move, on an empty stage.

  node tools/motion-lab.mjs list      every motion, by group and name
  node tools/motion-lab.mjs film      sheets of frames, with a metre grid
  node tools/motion-lab.mjs trails    the ways of hands, skates, hips, head and
                                      weapon, a dot for each frame, and speeds
  node tools/motion-lab.mjs numbers   what is wrong with it, in figures (45 s)

  --only heavy,carve*,hurt   motions by name, by how it starts, or by group
  --who 0,3                  0 Kiri, 1 Bo, 2 Juno, 3 Vale
  --repo DIR                 another checkout than this one
  --with DIR                 film, trails: a second one below it, same times
  --names before,now         what to call the two
  --out DIR                  where the files go; shots/motion if left out

film:
  --views side,front,top,game      also left, back, quarter
  --n 10 | --every 2 | --times 0,0.05     which frames, in seconds from the
  --from -0.1 --to 0.5                    contact or the start of the motion
  --look feet,elbowLeft --zoom 4   close-ups: feet, chest, head, hips, right,
                                   left, or a joint with its side
  --hz 144                         as drawn at that rate; also 30
  --bones --plain --solo           with bones, without marks, one skater
  --scale 160 --cols 5 --foe 1     pixels to the metre, frames in a row, whom
trails:
  --world                          through the world, not around the skater
numbers:
  --base DIR                       before and after, from an earlier run
  --quick                          leaves out what the animators cost
  --hz 60                          leaves out 144 and 30 frames a second
  --phase 0.4                      draws that much of a step after each tick, as
                                   any real screen does`;

const [, , command = "help", ...rest] = process.argv,
  flag = {};
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith("--")) throw new Error("What is " + rest[i] + "?");
  const k = rest[i].slice(2),
    v = rest[i + 1];
  if (v === undefined || (v.startsWith("--") && v.length > 2)) flag[k] = true;
  else ((flag[k] = v), i++);
}
const list = (v) => (v ? String(v).split(",") : null),
  num = (v) => (v == null ? undefined : +v),
  repo = path.resolve(flag.repo || "."),
  // Git leaves shots/ alone.
  out = path.resolve(flag.out || "shots/motion"),
  who = (list(flag.who) || ["0"]).map(Number);

const names = (all) => {
  const want = list(flag.only);
  if (!want) return all.map((s) => s.name);
  const got = all
    .filter((s) =>
      want.some(
        (w) =>
          s.name === w ||
          s.group === w ||
          (w.endsWith("*") && s.name.startsWith(w.slice(0, -1))),
      ),
    )
    .map((s) => s.name);
  if (!got.length) throw new Error("No scenario matches " + want);
  return got;
};
// Opens a page with the lab in it, once for each checkout, and takes pictures.
async function pictures(kind) {
  const { SCENARIOS } = await import("./motion-lab/scenarios.js");
  fs.mkdirSync(out, { recursive: true });
  const work = fs.mkdtempSync(path.join(out, ".lab-")),
    repos = flag.with ? [repo, path.resolve(flag.with)] : [repo],
    tags = list(flag.names) || ["before", "now"];
  let b = null;
  try {
    const code = [];
    for (const [i, r] of repos.entries())
      code.push(
        fs.readFileSync(
          await bundle(r, "page.js", path.join(work, i + ".js"), false),
          "utf8",
        ),
      );
    b = await launch(chromium);
    const page = await b.newPage();
    page.on("pageerror", (e) => console.log("page:", e.stack.slice(0, 900)));
    page.on(
      "console",
      (m) =>
        m.type() === "error" && console.log("page:", m.text().slice(0, 600)),
    );
    await page.goto("about:blank");
    for (const c of code)
      await page.evaluate(async (c) => {
        const u = URL.createObjectURL(
          new Blob([c], { type: "text/javascript" }),
        );
        (window.labs ??= []).push(await import(u));
        URL.revokeObjectURL(u);
      }, c);
    for (const name of names(SCENARIOS)) {
      const s = SCENARIOS.find((s) => s.name === name);
      for (const id of who) {
        if (s.who && !s.who.includes(id)) continue;
        const o = {
          hz: num(flag.hz) || 60,
          foe: num(flag.foe),
          views: list(flag.views),
          looks: list(flag.look),
          n: num(flag.n),
          every: num(flag.every),
          from: num(flag.from),
          to: num(flag.to),
          times: list(flag.times)?.map(Number),
          cols: num(flag.cols),
          scale: num(flag.scale),
          zoom: num(flag.zoom),
          bones: !!flag.bones,
          marks: !flag.plain,
          solo: !!flag.solo,
          world: !!flag.world,
          fault: flag.fault || null,
        };
        const url = await page.evaluate(
          async ([kind, name, id, o, tags]) => {
            let r = null;
            const of = labs.length;
            for (const [half, lab] of labs.entries()) {
              if (r) lab.share(r.sheet);
              r = await lab[kind](name, id, {
                ...o,
                of,
                half,
                tag: of > 1 ? tags[half] : "",
                // The second checkout shows the very same moments.
                times: (half && r.times) || o.times,
              });
            }
            return r.sheet.url();
          },
          [kind, name, id, o, tags],
        );
        const file = path.join(
          out,
          name + "-" + id + (kind === "film" ? "" : "-" + kind) + ".jpg",
        );
        fs.writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
        console.log(file);
      }
    }
  } finally {
    if (b) await b.close();
    fs.rmSync(work, { recursive: true, force: true });
  }
}
const run = {
  async list() {
    const { SCENARIOS } = await import("./motion-lab/scenarios.js");
    for (const s of SCENARIOS)
      console.log(
        s.group.padEnd(7),
        s.name.padEnd(18),
        s.strike ? "move " + s.strike : "",
        s.who ? "only skater " + s.who : "",
      );
  },
  film: () => pictures("film"),
  trails: () => pictures("trails"),
  // Measures, headless. Two workers, for other people use this machine too.
  async numbers() {
    const { SCENARIOS } = await import("./motion-lab/scenarios.js");
    fs.mkdirSync(out, { recursive: true });
    const work = fs.mkdtempSync(path.join(out, ".lab-")),
      started = Date.now(),
      all = list(flag.who) ? who : [0, 1, 2, 3],
      jobs = Math.min(+flag.jobs || 2, all.length);
    try {
      const engine = await bundle(
        repo,
        "engine.js",
        path.join(work, "engine.mjs"),
        true,
      );
      const parts = await Promise.all(
        Array.from({ length: jobs }, (_, k) => {
          const job = {
            engine,
            who: all.filter((_, i) => i % jobs === k),
            names: names(SCENARIOS),
            hz: (list(flag.hz) || ["60", "144", "30"]).map(Number),
            chain: flag.chain === "0" ? 0 : num(flag.chain) || 240,
            foe: num(flag.foe),
            fault: flag.fault || null,
            phase: num(flag.phase),
            cost: k === 0 && !flag.quick,
            out: path.join(work, k + ".json"),
          };
          return new Promise((done, fail) => {
            const p = spawn(
              process.execPath,
              [
                "--expose-gc",
                "--max-semi-space-size=64",
                fileURLToPath(
                  new URL("./motion-lab/count.mjs", import.meta.url),
                ),
                JSON.stringify(job),
              ],
              { stdio: ["ignore", "inherit", "pipe"] },
            );
            let err = "";
            p.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
            p.on("exit", (code) =>
              code
                ? fail(
                    // 2: it said what is wrong in a sentence.
                    Object.assign(
                      new Error(err.replace(/[^\n]{300,}/g, "...")),
                      { plain: code === 2 },
                    ),
                  )
                : done(JSON.parse(fs.readFileSync(job.out, "utf8"))),
            );
          });
        }),
      );
      const rows = parts.flatMap((p) => p.rows),
        cost = parts.map((p) => p.cost).find(Boolean),
        add = (m, name, v, note) => {
          const lim = m === "cost" ? 1000 : 64;
          rows.push({
            name,
            group: "cost",
            who: null,
            hz: 60,
            m,
            v,
            lim,
            ok: v <= lim,
            bad: v / lim,
            note,
          });
        };
      if (cost) {
        for (const c of cost.times)
          add(
            "cost",
            c.name,
            c.mean,
            "95 % under " + c.most.toFixed(0) + " us",
          );
        for (const [n, b] of cost.bytes) add("waste", n, b, "");
      }
      const git = (...a) => {
        try {
          return execFileSync("git", ["-C", repo, ...a], {
            stdio: ["ignore", "pipe", "ignore"],
          })
            .toString()
            .trim();
        } catch {
          return "";
        }
      };
      const data = {
        repo,
        commit: flag.commit || git("rev-parse", "--short", "HEAD"),
        changed: git("status", "--short", "-uno").split("\n").filter(Boolean),
        when: new Date().toISOString(),
        missed: parts.flatMap((p) => p.missed),
        rows,
        blows: parts.flatMap((p) => p.blows),
      };
      fs.writeFileSync(path.join(out, "numbers.json"), JSON.stringify(data));
      const old =
        flag.base &&
        JSON.parse(
          fs.readFileSync(
            fs.statSync(flag.base).isDirectory()
              ? path.join(flag.base, "numbers.json")
              : flag.base,
            "utf8",
          ),
        );
      const text = [
        "Motion lab, " +
          (data.commit || repo) +
          (data.changed.length ? " with changes" : "") +
          ", " +
          names(SCENARIOS).length +
          " scenarios, " +
          ((Date.now() - started) / 1000).toFixed(0) +
          " s",
        data.missed.length ? "WAITED IN VAIN: " + data.missed.join(", ") : "",
        summary(rows),
        "",
        "SCENARIOS, worst first",
        byScenario(rows),
        ...(rows.some((r) => r.m === "reach")
          ? [
              "",
              "BLOWS, the middle over skaters and speeds: from the end's last frame to",
              "the body, its speed into contact as a share of its peak, that peak and how",
              "long after contact it comes, the share of its way done, the trunk's turn",
              "into the blow, and from the pelvis' peak to the end's",
              byBlow(rows),
            ]
          : []),
        "",
        "WORST OF EACH MEASURE (one line a scenario; all of it is in numbers.json)",
        offenders(rows, +flag.top || 10),
        ...(old
          ? ["", "BEFORE (" + old.commit + ") AND NOW", compare(old.rows, rows)]
          : []),
      ].join("\n");
      fs.writeFileSync(path.join(out, "numbers.txt"), text + "\n");
      console.log(
        flag.full ? text : old ? compare(old.rows, rows) : summary(rows),
      );
      console.log("\n" + path.join(out, "numbers.txt"));
    } finally {
      fs.rmSync(work, { recursive: true, force: true });
    }
  },
  help() {
    console.log(HELP);
  },
};
if (!run[command]) throw new Error("No command " + command);
try {
  await run[command]();
} catch (e) {
  if (!e.plain) throw e;
  console.error(e.message);
  process.exitCode = 1;
}
