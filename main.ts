// Tumbleyard — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json with the vendored make.fun library, as the
// kit's starter does. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve it locally first with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps, as the kit's RULES.txt states them: the dossier text
// is capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ at
// most 993 files and 48 MiB, and no path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${refusalLines(out, caps, err).join('\n')}`);
  process.exitCode = 1;
}

// Every refusal buildDossier would make of the output directory, one line
// each: a cap it breaks (with the path and the measured value) or another
// rule a file breaks. buildDossier itself stops at the first, so this
// walks the tree again to list them all for the local run.
function refusalLines(dir: string, caps: DossierCaps, err: Error): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${rel} cannot be read`);
      return;
    }
    for (const e of items) {
      const p = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      if (Buffer.byteLength(p) > caps.game_path_max_bytes) {
        found.push(`dossier cap: game/${p} is a path of ${n(Buffer.byteLength(p))} bytes (max ${n(caps.game_path_max_bytes)})`);
      }
      const st = lstatSync(join(path, e.name));
      if (st.isDirectory()) walk(join(path, e.name), p);
      else if (st.isFile()) bytes += st.size;
      else found.push(`dossier: game/${p} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  };
  try {
    walk(gameDir, '');
  } catch {
    found.push('dossier: game/ is missing or not a directory');
  }
  if (entries > caps.game_max_files) found.push(`dossier cap: game/ has ${n(entries)} files and directories (max ${n(caps.game_max_files)})`);
  if (bytes > caps.game_max_bytes) found.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max ${n(caps.game_max_bytes)})`);
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  } catch {
    found.push('dossier: screenshots/ is missing or not a directory');
  }
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
    found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(DOSSIER_MAX_IMAGES)})`);
  }
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > DOSSIER_MAX_BYTES) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max ${n(DOSSIER_MAX_BYTES)})`);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
  }
  if (found.length === 0) return [`main.ts: no dossier.json written: ${err.message}`];
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ];
}
