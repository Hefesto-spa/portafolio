import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const landing = read('src/components/Landing.astro');
const escena = read('src/components/hero/escena.ts');

assert.match(landing, /import\(\s*['"]\.\.\/components\/hero\/escena['"]\s*\)/);
for (const re of [/forceContextLoss/, /visibilitychange/, /IntersectionObserver/, /pagehide/]) assert.match(escena + landing, re);
assert.doesNotMatch(landing, /--security=strict/);
console.log('Motion guards: OK (pruebas estáticas, no Lighthouse).');
