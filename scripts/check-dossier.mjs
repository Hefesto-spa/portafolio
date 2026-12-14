import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const page=read('src/components/Landing.astro');
assert.match(page, /<h1 id="h-hero"/);
assert.match(page, /getCasesByLang\(lang\)/);
assert.match(page, /data-menu-movil/);
assert.match(page, /data-hero-escena/);
assert.doesNotMatch(page, /dossier\.css|dossier-green\.css/);
assert.doesNotMatch(page, /--security=strict/);
// Higiene de repo público: sin rutas absolutas de usuario, direcciones privadas ni nombres de redes internas.
const raiz = fileURLToPath(new URL('..', import.meta.url));
const binario = /\.(ico|png|jpe?g|webp|avif|gif|woff2?|ttf|otf|eot|pdf|zip|gz|webm|mp4)$/i;
const revisados = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {cwd: raiz, encoding: 'utf8'})
  .split('\0')
  .filter(f => f && !binario.test(f))
  .filter(f => !f.startsWith('.superpowers/') && !f.startsWith('node_modules/') && !f.startsWith('dist/'))
  .filter(f => f !== 'package-lock.json' && f !== 'scripts/check-dossier.mjs')
  .filter(f => existsSync(join(raiz, f)));
const vetados = [
  /\/home\/[a-z]/i,
  /\/Users\/[a-z]/i,
  /(^|[\s"'`(])~\/[A-Za-z.]/m,
  /\/tmp\/ai-worktrees\b/i,
  /\b(tailscale|zerotier|headscale|ngrok)\b/i,
  /\.ts\.net\b/i,
  /\b100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/,
  /\b192\.168\.\d{1,3}\.\d{1,3}\b/,
  /\b10\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/,
  /\b172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}\b/,
];
const fugas = [];
for (const f of revisados) {
  const texto = readFileSync(join(raiz, f), 'utf8');
  for (const re of vetados) {
    const m = texto.match(re);
    if (m) fugas.push(`${f}: ${re} → «${m[0].trim()}»`);
  }
}
assert.deepEqual(fugas, [], 'Repo público: sin rutas de usuario, direcciones privadas ni redes internas.\n' + fugas.join('\n'));
console.log('Portada: contenido, privacidad y guardas pasaron.');
