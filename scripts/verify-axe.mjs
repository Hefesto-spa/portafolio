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

// axe deja «incomplete» el texto sobre el degradado de la cuadrícula: esta línea se mide por píxel.
const METADATOS_DE_CASO = '#main > p.font-mono';
const MINIMO_TEXTO = 4.5;

const violaciones = [];
const contrastes = [];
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

// Razón entre el color del texto y el píxel más desfavorable (el más claro) de su fondo real.
async function medirContraste(page, lienzo, ruta, modo, ancho) {
  const linea = page.locator(METADATOS_DE_CASO);
  assert.equal(await linea.count(), 1, `${ruta}: no se encontró la línea de metadatos`);
  const color = await linea.evaluate((el) => {
    const actual = getComputedStyle(el).color;
    el.style.color = 'transparent';
    return actual;
  });
  const png = (await linea.screenshot()).toString('base64');
  await linea.evaluate((el) => el.style.removeProperty('color'));
  const { razon, texto, fondo } = await lienzo.evaluate(async ({ png, color }) => {
    const imagen = new Image();
    imagen.src = `data:image/png;base64,${png}`;
    await imagen.decode();
    const canvas = document.createElement('canvas');
    canvas.width = imagen.width;
    canvas.height = imagen.height;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(imagen, 0, 0);
    const pixeles = g.getImageData(0, 0, canvas.width, canvas.height).data;
    g.fillStyle = color;
    g.fillRect(0, 0, 1, 1);
    const texto = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
    const luminancia = (rgb) => rgb
      .map((v) => v / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((suma, v, i) => suma + v * [0.2126, 0.7152, 0.0722][i], 0);
    const propia = luminancia(texto);
    let razon = Infinity;
    let fondo;
    for (let i = 0; i < pixeles.length; i += 4) {
      const rgb = [pixeles[i], pixeles[i + 1], pixeles[i + 2]];
      const otra = luminancia(rgb);
      const actual = (Math.max(propia, otra) + 0.05) / (Math.min(propia, otra) + 0.05);
      if (actual < razon) [razon, fondo] = [actual, rgb];
    }
    return { razon, texto, fondo };
  }, { png, color });
  const medida = `${ruta} · ${modo} · ${ancho}px · ${razon.toFixed(2)}:1 · texto rgb(${texto}) · fondo rgb(${fondo})`;
  contrastes.push(medida);
  if (razon < MINIMO_TEXTO) violaciones.push(`contraste-metadatos · ${medida} · ${METADATOS_DE_CASO}`);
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
      // Página en blanco para leer píxeles sin depender de la CSP del sitio.
      const lienzo = await contexto.newPage();
      await page.bringToFront();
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
        await medirContraste(page, lienzo, ruta, modo, ancho);
      }
      await contexto.close();
    }
  }
} finally {
  await browser.close();
}

assert.ok(analizadas.size > PORTADAS.length, 'no se analizaron las portadas y sus casos');
console.log(`axe ${axe.version}: ${analisis} análisis en ${analizadas.size} páginas: ${[...analizadas].join(' ')}`);
console.log(`\nContraste de los metadatos de caso (mínimo ${MINIMO_TEXTO}:1):\n${contrastes.join('\n')}`);
if (incompletos.length) console.log(`\nSin decidir, revisar a mano (${incompletos.length}):\n${incompletos.join('\n')}`);
if (violaciones.length) {
  console.error(`\nViolaciones (${violaciones.length}):\n${violaciones.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('\nSin violaciones.');
}
