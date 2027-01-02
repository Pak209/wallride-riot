// Every face and hideout that the crews' list asks for is there and is used.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CREW_LIST } from "../src/story/crews.js";

const at = (p) => new URL("../" + p, import.meta.url);
test("all eight crews have their boss, three members and a hideout", () => {
  const code = readFileSync(at("src/ui/portraits.js"), "utf8"),
    faces = readdirSync(at("faces")),
    homes = readdirSync(at("hideouts"));
  for (const k of CREW_LIST) {
    assert.ok(k.home?.length > 20, k.name);
    const files = [
      "boss-" + k.id,
      ...k.gang.map(([, name]) => k.id + "-" + name.toLowerCase()),
    ].map((f) => f + ".webp");
    for (const f of files) {
      assert.ok(faces.includes(f), f);
      assert.ok(code.includes("faces/" + f), f + " is shown");
    }
    assert.ok(homes.includes(k.id + ".webp"));
  }
});
test("no two people share a name, for the name finds the face", () => {
  const all = CREW_LIST.flatMap((k) => [k.boss, ...k.gang.map((g) => g[1])]);
  assert.equal(new Set(all).size, 32);
});
