// Packt alle Dateien aus public/ in src/static-assets.js, damit der Worker sie selbst ausliefert
// (kein separater Asset-Upload nötig).
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { createHash } from "node:crypto";

const root = new URL("../public/", import.meta.url).pathname;
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json",
};
const out = {};
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else out["/" + relative(root, p).split("\\").join("/")] = { t: types[extname(f)] || "application/octet-stream", b: readFileSync(p).toString("base64") };
  }
})(root);
const body = JSON.stringify(out);
const version = createHash("sha256").update(body).digest("hex").slice(0, 12);
writeFileSync(new URL("../src/static-assets.js", import.meta.url), `export const VERSION = "${version}";\nexport default ${body};\n`);
console.log("static assets:", Object.keys(out).length, "files, version", version);
