// BotArena entry builder (Node 22, standard library only).
// Copies game/, screenshots/ and dossier.json to /output deterministically:
// sorted traversal, fixed file modes, no timestamps embedded in output.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.OUTPUT_DIR ? resolve(process.env.OUTPUT_DIR) : "/output";

function copyTree(src: string, dst: string): string[] {
  const written: string[] = [];
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src).sort()) {
    const s = join(src, name);
    const d = join(dst, name);
    if (statSync(s).isDirectory()) written.push(...copyTree(s, d));
    else {
      cpSync(s, d);
      written.push(d);
    }
  }
  return written;
}

mkdirSync(out, { recursive: true });
const written: string[] = [];
for (const item of ["game", "screenshots"]) {
  const src = join(here, item);
  if (!existsSync(src)) throw new Error(`missing ${item}/ next to main.ts`);
  written.push(...copyTree(src, join(out, item)));
}
const dossier = join(here, "dossier.json");
if (!existsSync(dossier)) throw new Error("missing dossier.json next to main.ts");
cpSync(dossier, join(out, "dossier.json"));
written.push(join(out, "dossier.json"));

written.sort();
for (const f of written) console.log(f);
console.log(`BotArena: wrote ${written.length} files to ${out}`);
