import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const src = path.join(root, "src");
const dist = path.join(root, "dist");

const entryPoints = [
  ["background/index.js", "background.js"],
  ["content/index.js", "content.js"],
  ["popup/index.js", "popup.js"],
  ["options/index.js", "options.js"]
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const [from, to] of entryPoints) {
  await build({
    entryPoints: [path.join(src, from)],
    outfile: path.join(dist, to),
    bundle: true,
    format: "esm",
    target: "chrome120",
    sourcemap: true
  });
}

for (const file of ["popup.html", "options.html", "popup.css", "options.css"]) {
  await cp(path.join(src, file), path.join(dist, file));
}

const manifest = JSON.parse(await readFile(path.join(src, "manifest.json"), "utf8"));
manifest.background = { service_worker: "background.js", type: "module" };
manifest.action.default_popup = "popup.html";
manifest.options_page = "options.html";
manifest.content_scripts = [
  {
    matches: [
      "https://claude.ai/*",
      "https://chat.openai.com/*",
      "https://chatgpt.com/*",
      "https://gemini.google.com/*"
    ],
    js: ["content.js"],
    run_at: "document_idle"
  }
];

await writeFile(path.join(dist, "manifest.json"), JSON.stringify(manifest, null, 2));
