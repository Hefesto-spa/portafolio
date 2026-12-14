import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { escenaPermitida, SECUENCIA, type Capacidades } from '../../src/lib/hero/capacidad';

const leer = (ruta: string) => readFileSync(fileURLToPath(new URL(`../../${ruta}`, import.meta.url)), 'utf8');
const base: Capacidades = { reducirMovimiento: false, webgl2: true, anchoVentana: 1440, ahorroDatos: false, nucleos: 8, memoriaGb: 8 };

describe('cuándo hay escena', () => {
  it('con capacidades completas sí', () => expect(escenaPermitida(base)).toBe(true));
  it.each<[string, Partial<Capacidades>]>([
    ['prefers-reduced-motion', { reducirMovimiento: true }],
    ['sin WebGL2', { webgl2: false }],
    ['640 px', { anchoVentana: 640 }],
    ['ahorro de datos', { ahorroDatos: true }],
    ['4 núcleos', { nucleos: 4 }],
    ['4 GB', { memoriaGb: 4 }],
  ])('no con %s', (_n, cambio) => expect(escenaPermitida({ ...base, ...cambio })).toBe(false));
  it('641 px y datos de hardware desconocidos no bloquean', () => {
    expect(escenaPermitida({ ...base, anchoVentana: 641, nucleos: undefined, memoriaGb: undefined })).toBe(true);
  });
  it('la secuencia dura 2,4 s', () => {
    expect(SECUENCIA).toEqual({ total: 2.4, forja: [0.2, 1.4], temple: [1.4, 2.4], desplazamientoTitulo: 0.12 });
  });
});

describe('presupuesto de la escena (estático)', () => {
  const escena = leer('src/components/hero/escena.ts');
  const landing = leer('src/components/Landing.astro');
  it('dos draw calls, 330 nodos y pixel ratio tope 1,5', () => {
    expect(escena).toMatch(/InstancedMesh/);
    expect(escena).toMatch(/LineSegments/);
    expect(escena).toMatch(/\b330\b/);
    expect(escena).toMatch(/setPixelRatio\(\s*Math\.min\([^)]*1\.5\s*\)\s*\)/);
  });
  it('se pausa y se limpia', () => {
    for (const re of [/IntersectionObserver/, /visibilitychange/, /webglcontextlost/, /forceContextLoss/, /ScrollTrigger/, /scrub/]) expect(escena).toMatch(re);
    expect(escena).not.toMatch(/pin\s*:\s*true/);
  });
  it('el título nunca empieza invisible', () => {
    const titulo = existsSync(fileURLToPath(new URL('../../src/lib/hero/titulo.ts', import.meta.url))) ? leer('src/lib/hero/titulo.ts') : '';
    for (const fuente of [escena, titulo]) expect(fuente).not.toMatch(/autoAlpha|opacity\s*:\s*0(?![.\d])/);
    expect(leer('src/styles/portafolio.css')).not.toMatch(/(#h-hero|h1|pf-hero-linea)[^{]*\{[^}]*opacity\s*:\s*0(?![.\d])/);
  });
  it('three y gsap se cargan después, nunca en el HTML inicial', () => {
    expect(landing).toMatch(/import\(\s*['"]\.\.\/components\/hero\/escena['"]\s*\)/);
    expect(landing).not.toMatch(/^\s*import[^;]*from\s*['"](three|gsap)/m);
  });
});
