// The name of the game stands in one place.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { NAME, MARK } from "../src/core/name.js";
const root = new URL("..", import.meta.url).pathname;

test("nothing shown to a player has the name written out, or the old one", () => {
  const files = ["game.js", "art.js", "index.html"];
  const walk = (d) => {
    for (const f of readdirSync(join(root, d), { withFileTypes: true }))
      f.isDirectory()
        ? walk(d + "/" + f.name)
        : /\.(js|css)$/.test(f.name) && files.push(d + "/" + f.name);
  };
  walk("src");
  for (const f of files) {
    if (f === "src/core/name.js") continue;
    const text = readFileSync(join(root, f), "utf8")
      .split("\n")
      .filter((l) => !/^\s*\/\//.test(l))
      .join("\n");
    assert.ok(!text.includes(NAME), f + " has the name");
    assert.doesNotMatch(text, /wallride riot|\bRIOT\b|\bRiot\b/, f);
  }
});
test("the iPhone shows it, and it fits under the icon and on the signs", () => {
  const plist = readFileSync(join(root, "ios/Info.plist"), "utf8");
  assert.match(plist, new RegExp("DisplayName</key><string>" + NAME + "<"));
  assert.ok(NAME.length <= 13 && MARK.length <= 6);
});
