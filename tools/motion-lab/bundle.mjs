// Builds the lab's code together with one checkout's own modules, for Node or
// for a page. `@repo/` in the lab's files is that checkout.
import { build } from "esbuild";
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
export async function bundle(repo, entry, outfile, node) {
  repo = realpathSync(repo);
  if (!existsSync(path.join(repo, "src/animation/retarget.js")))
    throw new Error(repo + " is not a checkout of the game");
  await build({
    entryPoints: [path.join(here, entry)],
    outfile,
    bundle: true,
    format: "esm",
    platform: node ? "node" : "browser",
    target: node ? "node18" : "chrome110",
    logLevel: "silent",
    // The checkout may have lost a name the lab could do without.
    logOverride: { "import-is-undefined": "silent" },
    define: { DEBUG: "true" },
    loader: { ".png": "dataurl", ".webp": "dataurl", ".glb": "binary" },
    plugins: [
      {
        name: "repo",
        setup(b) {
          b.onResolve({ filter: /^@repo\// }, (q) => {
            const file = path.join(repo, q.path.slice(6));
            return existsSync(file)
              ? { path: file }
              : { path: q.path, namespace: "gone" };
          });
          // One Three.js for both, the checkout's.
          b.onResolve({ filter: /^three(\/|$)/ }, (q) =>
            q.pluginData === "three"
              ? undefined
              : b.resolve(q.path, {
                  resolveDir: repo,
                  kind: q.kind,
                  pluginData: "three",
                }),
          );
          b.onLoad({ filter: /.*/, namespace: "gone" }, () => ({
            contents: "export {}",
          }));
        },
      },
    ],
  }).catch((e) => {
    // Somebody is at work there: say what is missing, not where in esbuild.
    const at = (m) =>
      m.location ? m.location.file + ":" + m.location.line + "  " : "";
    if (!e.errors?.length) throw e;
    const plain = new Error(
      repo +
        " does not build:\n" +
        e.errors.map((m) => "  " + at(m) + m.text).join("\n"),
    );
    plain.plain = true;
    throw plain;
  });
  return outfile;
}
