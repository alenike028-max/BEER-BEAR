import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
const base = { bundle: true, minify: true, format: 'esm', target: 'es2022', logLevel: 'warning' };
await rm('dist', { recursive: true, force: true });
await mkdir('dist/web', { recursive: true });
const page = await readFile('src/client/index.html', 'utf8');
// stessa impronta in pagina e codice: se durante un aggiornamento arrivano versioni diverse, il gioco si ricarica
const trial = await build({ ...base, entryPoints: ['src/client/main.js'], outdir: 'x', write: false, loader: { '.woff2': 'file' }, define: { SOLO: 'false', BUILD: '""' } });
const id = createHash('sha256').update(page); for (const f of trial.outputFiles) id.update(f.contents);
const BUILD = id.digest('hex').slice(0, 12), html = page.replace('<html lang="it">', `<html lang="it" data-build="${BUILD}">`);
// versione completa, servita da Node
await build({ ...base, entryPoints: ['src/client/main.js'], outdir: 'dist/web', loader: { '.woff2': 'file' }, define: { SOLO: 'false', BUILD: JSON.stringify(BUILD) } });
await writeFile('dist/web/index.html', html);
// versione solo: un unico file che si apre da sé
const out = await build({ ...base, entryPoints: ['src/client/main.js'], outdir: 'x', write: false, loader: { '.woff2': 'dataurl' }, define: { SOLO: 'true', BUILD: JSON.stringify(BUILD) } });
const js = out.outputFiles.find(f => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
const css = out.outputFiles.find(f => f.path.endsWith('.css')).text;
await writeFile('dist/beer-bear-solo.html', html
  .replace('<link rel="stylesheet" href="main.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="main.js"></script>', () => `<script type="module">${js}</script>`));
