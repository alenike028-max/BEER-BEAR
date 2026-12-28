import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
// modelli e fotografie dei materiali: file a parte sul sito, dentro la pagina nella versione da solo
const assets = (solo) => ({ name: 'assets', setup(b) {
  b.onResolve({ filter: /^(modelli|materiali|corpi)$/ }, (a) => a.path === 'corpi' ? { path: resolve('src/assets/corpi.bin') } : a.path === 'modelli' ? { path: resolve(`src/assets/modelli${solo ? '-solo' : ''}.glb`) } : { path: a.path, namespace: 'mat' });
  b.onLoad({ filter: /.*/, namespace: 'mat' }, async () => { const f = (await readdir('src/assets/mat')).filter(n => n.endsWith('.webp')).sort(); return { resolveDir: resolve('src/assets/mat'), contents: f.map((n, i) => `import f${i} from './${n}';`).join('') + `export default {${f.map((n, i) => `'${n.slice(0, -5)}':f${i}`)}}` }; });
} });
const files = { '.bin': 'file', '.woff2': 'file', '.glb': 'file', '.webp': 'file' }, inline = { '.bin': 'dataurl', '.woff2': 'dataurl', '.glb': 'dataurl', '.webp': 'dataurl' };
const base = { bundle: true, minify: true, format: 'esm', target: 'es2022', logLevel: 'warning' };
await rm('dist', { recursive: true, force: true });
await mkdir('dist/web', { recursive: true });
const page = await readFile('src/client/index.html', 'utf8');
// stessa impronta in pagina e codice: se durante un aggiornamento arrivano versioni diverse, il gioco si ricarica
const trial = await build({ ...base, entryPoints: ['src/client/main.js'], outdir: 'x', write: false, loader: files, plugins: [assets(false)], define: { SOLO: 'false', BUILD: '""' } });
const id = createHash('sha256').update(page); for (const f of trial.outputFiles) id.update(f.contents);
const BUILD = id.digest('hex').slice(0, 12), html = page.replace('<html lang="it">', `<html lang="it" data-build="${BUILD}">`);
// versione completa, servita da Node
await build({ ...base, entryPoints: ['src/client/main.js'], outdir: 'dist/web', loader: files, plugins: [assets(false)], define: { SOLO: 'false', BUILD: JSON.stringify(BUILD) } });
await writeFile('dist/web/index.html', html);
// versione solo: un unico file che si apre da sé
const out = await build({ ...base, entryPoints: ['src/client/main.js'], outdir: 'x', write: false, loader: inline, plugins: [assets(true)], define: { SOLO: 'true', BUILD: JSON.stringify(BUILD) } });
const js = out.outputFiles.find(f => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
const css = out.outputFiles.find(f => f.path.endsWith('.css')).text;
await writeFile('dist/beer-bear-solo.html', html
  .replace('<link rel="stylesheet" href="main.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="main.js"></script>', () => `<script type="module">${js}</script>`));
