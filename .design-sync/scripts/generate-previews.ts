// Writes the Claude Design adapters to .design-sync/previews/ from the stories
// tagged `design-sync`, and removes adapters no story module generates any
// more. Run from anywhere: npm run generate-previews.
//
// Runs under Node's type stripping: erasable syntax only, and relative
// imports carry their .ts extension.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PREVIEWS_DIR, generatePreviews } from "./previewGenerator.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const dir = join(root, PREVIEWS_DIR);
const previews = generatePreviews(root);

let written = 0;
for (const [file, content] of previews) {
  const path = join(dir, file);
  if (existsSync(path) && readFileSync(path, "utf8") === content) continue;
  writeFileSync(path, content);
  written++;
}

// Only .tsx files are adapters; composeStory.ts and tsconfig.json stay.
const removed = readdirSync(dir).filter((file) => file.endsWith(".tsx") && !previews.has(file));
for (const file of removed) rmSync(join(dir, file));

console.log(`${previews.size} adapters in ${PREVIEWS_DIR}: ${written} written, ${removed.length} removed${removed.length ? ` (${removed.join(", ")})` : ""}.`);
