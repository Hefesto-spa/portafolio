#!/usr/bin/env node
/**
 * Genera una instantánea de contenido de demostración para probar el build del
 * sitio con contenido firmado. Todos los datos son inventados.
 *
 *   node scripts/instantanea-demo.mjs <dir-destino>
 *
 * Escribe en <dir-destino> la instantánea (manifiesto.json, manifiesto.sig,
 * contenido.json) y en <dir-destino>.pub.pem la clave pública. La clave privada
 * no se escribe en ningún sitio. No escribe nada dentro del repositorio.
 */
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const destino = process.argv[2];
if (!destino) {
  console.error('uso: node scripts/instantanea-demo.mjs <dir-destino>');
  process.exit(64);
}

const raizRepo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(destino);
if (dir === raizRepo || dir.startsWith(raizRepo + sep)) {
  console.error(`el destino no puede estar dentro del repositorio (${raizRepo})`);
  process.exit(64);
}

const generadoEn = new Date().toISOString();

const casos = [
  {
    slug: 'caso-demo',
    categoria: 'Architecture',
    criticidad: 'high',
    titulo: { es: 'Caso de demostración', en: 'Demonstration case' },
    resumen: {
      es: 'Caso inventado para comprobar el build con contenido firmado.',
      en: 'Invented case to check the build with signed content.',
    },
    cuerpo: {
      es: '## Contexto\n\nTexto de ejemplo del caso de demostración.\n\n- Un punto\n- Otro punto',
      en: '## Context\n\nSample text of the demonstration case.\n\n- One point\n- Another point',
    },
    stack: ['Astro', 'TypeScript'],
    publicado_en: '2026-11-20',
  },
  {
    slug: 'demo-english-only',
    categoria: 'Documentation',
    criticidad: 'medium',
    titulo: { es: null, en: 'English-only demonstration case' },
    resumen: { es: null, en: 'A case that only exists in English.' },
    cuerpo: { es: null, en: '## Context\n\nThis case only exists in English.' },
    stack: ['Markdown'],
    publicado_en: '2026-11-22',
  },
];

const contenido = { esquema: 1, generado_en: generadoEn, casos, medios: [] };
const contenidoBytes = Buffer.from(`${JSON.stringify(contenido, null, 2)}\n`, 'utf8');

const manifiesto = {
  esquema: 1,
  generado_en: generadoEn,
  archivos: { 'contenido.json': createHash('sha256').update(contenidoBytes).digest('hex') },
  conteo: { casos: casos.length },
};
const manifiestoBytes = Buffer.from(JSON.stringify(manifiesto), 'utf8');

const { publicKey, privateKey } = generateKeyPairSync('ed25519');

mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'contenido.json'), contenidoBytes);
writeFileSync(join(dir, 'manifiesto.json'), manifiestoBytes);
writeFileSync(join(dir, 'manifiesto.sig'), sign(null, manifiestoBytes, privateKey).toString('base64'));
writeFileSync(`${dir}.pub.pem`, publicKey.export({ type: 'spki', format: 'pem' }));

console.log(`Instantánea de demostración escrita en ${dir}`);
console.log(`Clave pública en ${dir}.pub.pem`);
console.log('Para publicar con ella:');
console.log(`  CONTENIDO_DIR=${dir} CONTENIDO_CLAVE_PUBLICA=${dir}.pub.pem npm run build`);
