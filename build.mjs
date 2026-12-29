import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { watch } from 'node:fs';
const dev = process.argv.includes('--dev');
async function compile() {
  const {
    outputFiles: [js],
  } = await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    target: 'es2021',
    minify: true,
    write: false,
    loader: { '.mp3': 'dataurl' },
    legalComments: 'inline',
  });
  let css = await readFile('src/ui.css', 'utf8');
  for (const [full, path] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
    const mime = path.endsWith('.woff2') ? 'font/woff2' : 'image/webp';
    css = css.replaceAll(
      full,
      'url(data:' + mime + ';base64,' + (await readFile(path)).toString('base64') + ')',
    );
  }
  if (/url\((?!data:)/.test(css)) throw Error('Se encontró un recurso externo en el CSS.');
  const doc = (await readFile('src/index.html', 'utf8'))
    .replace('/*STYLES*/', () => css)
    .replace('/*SCRIPT*/', () => js.text.replaceAll('</script', '<\\/script'));
  await mkdir('dist', { recursive: true });
  let licenses = '';
  for (const pkg of ['three','@fontsource-variable/signika-negative', '@fontsource/lilita-one'])
    licenses += pkg + '\n' + (await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')) + '\n';
  await writeFile('dist/LICENCIAS.txt', licenses);
  await writeFile('dist/index.html', doc + '\n<!--\n' + licenses.replaceAll('--', '—') + '\n-->\n');
  console.log('Gambit TD · ' + (Buffer.byteLength(doc) / 1048576).toFixed(2) + ' MiB');
}
await compile();
if (dev) {
  let timer;
  for (const dir of ['src', 'assets'])
    watch(dir, () => {
      clearTimeout(timer);
      timer = setTimeout(() => compile().catch(console.error), 100);
    });
  const port = Number(process.env.PORT) || 5187;
  createServer(async (req, res) => {
    const text = req.url === '/LICENCIAS.txt';
    res.writeHead(200, {
      'Content-Type': text ? 'text/plain' : 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(await readFile(text ? 'dist/LICENCIAS.txt' : 'dist/index.html'));
  }).listen(port, '127.0.0.1', () => console.log('Local: http://127.0.0.1:' + port + '/'));
}
