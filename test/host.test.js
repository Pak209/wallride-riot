// The server as it runs on the internet: names, other pages, the proxy, and that it
// needs nothing but its own files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanName, decent } from "../src/net/names.js";
import { PROTOCOL } from "../src/net/room.js";
const back = (s) =>
  s.replace(/[a-z]/gi, (c) => {
    const a = c < "a" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - a + 13) % 26) + a);
  });

test("names stay as they are if they are decent", () => {
  for (const n of [
    "Ana",
    "Zoë",
    "Łukasz",
    "あきら",
    "Мария",
    "Cassandra",
    "Dickens",
    "Scunthorpe"[0] + "am",
    "Essex Girl",
    "Grape Ape",
    "Hancock",
    "Bassline",
    "Sussex",
    "Therapist"[0] + "om",
    "Cockatoo",
    "Titan",
    "Analise",
    "xX_Kai_Xx",
    "Mr. Big",
    "Assassin",
    "Modest",
    "Nightwalker",
    "K1RI",
    "88 Keys",
    "Passat",
  ])
    assert.equal(cleanName(n), n);
  assert.equal(cleanName("  a   b  "), "a b");
  assert.equal(cleanName("<b>Zed</b>"), "bZedb");
  assert.equal(cleanName("\u3164\u3164"), "Skater");
  assert.equal(cleanName(null), "Skater");
  assert.ok(cleanName("x".repeat(99)).length === 14);
});
test("and others do not", () => {
  for (const n of [
    "shpx",
    "SHPX lbh",
    "s.h.p.x",
    "sHpXre",
    "Shhhpx",
    "ovgpu",
    "OvgpuObl",
    "nff",
    "n f f",
    "Ovt Pbpx",
    "xxx",
    "anmv",
  ])
    assert.equal(decent(back(n)), false, n);
  for (const n of [
    "fuck".replace("u", "ü"),
    "sh1t",
    "n4zi",
    "FatAss",
    "admin",
    "Mod",
  ])
    assert.equal(cleanName(n), "Skater", n);
});
test("the server runs from its own files and lets in whom it should", async () => {
  const at = mkdtempSync(join(tmpdir(), "host-")),
    root = new URL("..", import.meta.url).pathname;
  for (const d of ["src", "server", "package.json"])
    cpSync(join(root, d), join(at, d), { recursive: true });
  writeFileSync(join(at, "Wallride-Riot-Demo.html"), "<p>the page");
  const s = spawn(process.execPath, ["server/main.js"], {
    cwd: at,
    env: {
      PORT: "18231",
      HOST: "127.0.0.1",
      ORIGINS: "wallride://game",
      PROXIED: "1",
    },
  });
  let out = "";
  s.stdout.on("data", (d) => (out += d));
  s.stderr.on("data", (d) => (out += d));
  const web = "http://127.0.0.1:18231",
    ask = (origin, ip = "1.1.1.1") =>
      fetch(web + "/online", {
        method: "POST",
        body: "{}",
        headers: {
          ...(origin && { origin }),
          "x-forwarded-for": "9.9.9.9, " + ip,
        },
      });
  try {
    for (let i = 0; !out.includes("Open on port"); i++) {
      assert.ok(i < 200 && s.exitCode === null, out);
      await new Promise((go) => setTimeout(go, 50));
    }
    const r = await fetch(web);
    assert.equal(await r.text(), "<p>the page");
    const again = await fetch(web, {
      headers: { "if-none-match": r.headers.get("etag") },
    });
    assert.equal(again.status, 304);
    assert.equal(await (await fetch(web + "/health")).text(), "ok");
    assert.equal((await fetch(web + "/server/main.js")).status, 404);
    const app = await ask("wallride://game");
    assert.equal(
      app.headers.get("access-control-allow-origin"),
      "wallride://game",
    );
    assert.equal((await app.json()).v, PROTOCOL);
    assert.equal((await ask(web)).status, 200);
    assert.equal((await ask("https://elsewhere.example")).status, 403);
    assert.equal((await ask("null")).status, 403);
    // One address that asks without end is stopped, others are not.
    let last = 200;
    for (let i = 0; i < 70; i++) last = (await ask("", "2.2.2.2")).status;
    assert.equal(last, 429);
    assert.equal((await ask("", "3.3.3.3")).status, 200);
    // A room starts a thread, which has its files too.
    const ws = new WebSocket("ws://127.0.0.1:18231/online"),
      got = await new Promise((go, no) => {
        const all = [];
        ws.onerror = no;
        ws.onopen = () => ws.send(JSON.stringify({ t: "find", v: PROTOCOL }));
        ws.onmessage = ({ data }) => {
          all.push(JSON.parse(data));
          if (all.at(-1).t === "door")
            ws.send(
              JSON.stringify({
                t: "hello",
                v: PROTOCOL,
                name: "Ana",
                save: {},
                seat: 0,
              }),
            );
          if (all.at(-1).t === "lobby" || all.at(-1).t === "no") go(all.at(-1));
        };
      });
    assert.equal(got.t, "lobby");
    ws.close();
    const end = new Promise((go) => s.once("exit", go));
    s.kill("SIGTERM");
    assert.equal(await end, 0);
  } finally {
    s.kill("SIGKILL");
    rmSync(at, { recursive: true, force: true });
  }
});
