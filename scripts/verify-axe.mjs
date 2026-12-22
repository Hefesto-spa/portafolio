// WCAG automático con axe-core en claro y oscuro, escritorio y móvil, contra el preview.
import { chromium } from 'playwright';
import axe from 'axe-core';
import assert from 'node:assert/strict';

const BASE = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4321';
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const MODOS = ['light', 'dark'];
const ANCHOS = [1440, 390];
const PORTADAS = ['/', '/en/'];
// Un caso solo en inglés vive en /cases/ aunque lo enlace la portada /en/.
const ENLACES_A_CASOS = 'a[href^="/cases/"], a[href^="/en/cases/"]';

const violaciones = [];
const incompletos = [];
const analizadas = new Set();
let analisis = 0;

async function analizar(page, ruta, modo, ancho, estado) {
  await page.evaluate(axe.source);
  const r = await page.evaluate(
    (values) => window.axe.run(document, { runOnly: { type: 'tag', values } }),
    ETIQUETAS,
  );
  analisis++;
  analizadas.add(ruta);
  for (const [destino, lista] of [[violaciones, r.violations], [incompletos, r.incomplete]]) {
    for (const regla of lista) {
      for (const nodo of regla.nodes) {
        const detalle = [...nodo.any, ...nodo.all, ...nodo.none].map((c) => c.message).join(' | ');
        destino.push(`${regla.id} · ${ruta} · ${modo} · ${ancho}px · ${estado} · ${nodo.target.join(' ')} · ${detalle}`);
      }
    }
  }
}

const browser = await chromium.launch({ headless: true });
try {
  for (const modo of MODOS) {
    for (const ancho of ANCHOS) {
      const contexto = await browser.newContext({
        viewport: { width: ancho, height: ancho === 390 ? 844 : 900 },
        colorScheme: modo,
        reducedMotion: 'reduce',
      });
      const page = await contexto.newPage();
      const abrir = async (ruta) => {
        const respuesta = await page.goto(BASE + ruta, { waitUntil: 'networkidle' });
        assert.equal(respuesta?.status(), 200, `${ruta} no responde 200`);
      };
      const casos = new Set();

      for (const portada of PORTADAS) {
        await abrir(portada);
        const enlaces = await page.locator(ENLACES_A_CASOS)
          .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        assert.ok(enlaces.length > 0, `${portada} no enlaza ningún caso`);
        for (const enlace of enlaces) casos.add(enlace);
        await analizar(page, portada, modo, ancho, 'inicial');

        if (ancho === 390) {
          const menu = page.locator('[data-menu-movil]');
          await menu.locator('summary').click();
          assert.equal(await menu.evaluate((el) => el.open), true, 'el menú móvil no abrió');
          await analizar(page, portada, modo, ancho, 'menú abierto');
          await menu.locator('summary').click();
        }

        const detalle = page.locator('#casos details').first();
        await detalle.locator('summary').click();
        assert.equal(await detalle.evaluate((el) => el.open), true, 'el detalle del caso no abrió');
        await analizar(page, portada, modo, ancho, 'detalle abierto');
      }

      for (const ruta of casos) {
        await abrir(ruta);
        await analizar(page, ruta, modo, ancho, 'inicial');
      }
      await contexto.close();
    }
  }
} finally {
  await browser.close();
}

assert.ok(analizadas.size > PORTADAS.length, 'no se analizaron las portadas y sus casos');
console.log(`axe ${axe.version}: ${analisis} análisis en ${analizadas.size} páginas: ${[...analizadas].join(' ')}`);
if (incompletos.length) console.log(`\nSin decidir, revisar a mano (${incompletos.length}):\n${incompletos.join('\n')}`);
if (violaciones.length) {
  console.error(`\nViolaciones (${violaciones.length}):\n${violaciones.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('\nSin violaciones.');
}
