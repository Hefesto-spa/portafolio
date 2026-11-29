import { describe, expect, it } from 'vitest';
import { casosDesdeContenido, rutaDeCaso } from '../../src/lib/contenido/casos';
import { EsquemaContenido } from '../../src/lib/contenido/esquema';
import { casoDemo } from './ayuda';

const contenido = EsquemaContenido.parse({
  esquema: 1,
  generado_en: '2026-11-29T12:00:00Z',
  casos: [
    casoDemo,
    {
      ...casoDemo,
      slug: 'solo-ingles',
      titulo: { es: null, en: 'English only' },
      resumen: { es: null, en: null },
      cuerpo: { es: null, en: 'Body <script>alert(1)</script>' },
      publicado_en: '2026-11-25',
    },
    {
      ...casoDemo,
      slug: 'sin-cuerpo-en',
      cuerpo: { es: 'Solo español.', en: null },
      publicado_en: '2026-11-01',
    },
  ],
});

describe('casosDesdeContenido', () => {
  const casos = casosDesdeContenido(contenido);

  it('genera un caso por idioma disponible, más recientes primero', () => {
    expect(casos.map((c) => `${c.slug}:${c.lang}`)).toEqual([
      'solo-ingles:en',
      'caso-demo:es',
      'caso-demo:en',
      'sin-cuerpo-en:es',
    ]);
  });

  it('asigna rutas sin colisiones', () => {
    expect(new Set(casos.map((c) => c.href)).size).toBe(casos.length);
    expect(Object.fromEntries(casos.map((c) => [`${c.slug}:${c.lang}`, c.href]))).toEqual({
      'solo-ingles:en': '/cases/solo-ingles/',
      'caso-demo:es': '/cases/caso-demo/',
      'caso-demo:en': '/en/cases/caso-demo/',
      'sin-cuerpo-en:es': '/cases/sin-cuerpo-en/',
    });
  });

  it('renderiza el cuerpo como HTML seguro y completa los campos', () => {
    const es = casos.find((c) => c.slug === 'caso-demo' && c.lang === 'es')!;
    expect(es.html).toMatch(/<h2[^>]*>Contexto<\/h2>/);
    expect(es.title).toBe('Título demo');
    expect(es.summary).toBe('Resumen demo');
    expect(es.readingMinutes).toBeGreaterThanOrEqual(1);
    expect(es.source).toBe('cms');
    expect(es.Content).toBeUndefined();

    const en = casos.find((c) => c.slug === 'solo-ingles')!;
    expect(en.summary).toBe('');
    expect(en.html).not.toMatch(/<script/i);
  });
});

describe('rutaDeCaso', () => {
  it('solo el inglés de un caso con español va bajo /en/', () => {
    expect(rutaDeCaso('a', 'es', true)).toBe('/cases/a/');
    expect(rutaDeCaso('a', 'en', true)).toBe('/en/cases/a/');
    expect(rutaDeCaso('a', 'en', false)).toBe('/cases/a/');
  });
});
