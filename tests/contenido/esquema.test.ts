import { describe, expect, it } from 'vitest';
import { EsquemaContenido, EsquemaManifiesto, VERSION_ESQUEMA } from '../../src/lib/contenido/esquema';

const caso = {
  slug: 'caso-demo',
  categoria: 'Architecture',
  criticidad: 'high',
  titulo: { es: 'Título', en: 'Title' },
  resumen: { es: 'Resumen', en: null },
  cuerpo: { es: '## Contexto', en: '## Context' },
  stack: ['Laravel'],
  publicado_en: '2026-11-20',
};
const base = { esquema: 1, generado_en: '2026-11-29T12:00:00Z', casos: [caso] };

describe('EsquemaContenido', () => {
  it('acepta un contenido válido y deja medios en [] por omisión', () => {
    const c = EsquemaContenido.parse(base);
    expect(VERSION_ESQUEMA).toBe(1);
    expect(c.casos[0].slug).toBe('caso-demo');
    expect(c.medios).toEqual([]);
  });

  it('ignora claves desconocidas', () => {
    const c = EsquemaContenido.parse({ ...base, futuro: { x: 1 } }) as Record<string, unknown>;
    expect(c.futuro).toBeUndefined();
  });

  it.each([
    ['slug con mayúsculas', { ...caso, slug: 'Caso' }],
    ['slug con barra', { ...caso, slug: 'a/b' }],
    ['criticidad desconocida', { ...caso, criticidad: 'urgent' }],
    ['bilingüe con ambos nulos', { ...caso, titulo: { es: null, en: null } }],
    ['bilingüe con cadena vacía', { ...caso, titulo: { es: '', en: 'Title' } }],
    ['fecha inválida', { ...caso, publicado_en: 'ayer' }],
    ['stack no es lista', { ...caso, stack: 'Laravel' }],
  ])('rechaza %s', (_nombre, malo) => {
    expect(EsquemaContenido.safeParse({ ...base, casos: [malo] }).success).toBe(false);
  });

  it('rechaza un medio fuera de medios/', () => {
    const medios = [{ ruta: '../secreto.txt', tipo: 'text/plain', alt: { es: 'x', en: null } }];
    expect(EsquemaContenido.safeParse({ ...base, medios }).success).toBe(false);
  });
});

describe('EsquemaManifiesto', () => {
  it('acepta un manifiesto válido', () => {
    const m = EsquemaManifiesto.parse({
      esquema: 1,
      generado_en: '2026-11-29T12:00:00Z',
      archivos: { 'contenido.json': 'a'.repeat(64) },
      conteo: { casos: 1 },
    });
    expect(m.archivos['contenido.json']).toHaveLength(64);
  });

  it('rechaza un hash que no es sha256 hex', () => {
    const r = EsquemaManifiesto.safeParse({
      esquema: 1, generado_en: '2026-11-29T12:00:00Z', archivos: { 'contenido.json': 'XYZ' }, conteo: {},
    });
    expect(r.success).toBe(false);
  });
});
