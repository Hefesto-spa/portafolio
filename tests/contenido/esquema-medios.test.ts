import { describe, expect, it } from 'vitest';
import { EsquemaContenido } from '../../src/lib/contenido/esquema';

const base = {
  esquema: 1,
  generado_en: '2026-11-29T12:00:00Z',
  casos: [],
  medios: [] as unknown[],
};

describe('texto alternativo de los medios', () => {
  it('exige al menos un idioma presente', () => {
    const medios = [{ ruta: 'medios/a.jpg', tipo: 'image/jpeg', alt: { es: null, en: null } }];
    expect(EsquemaContenido.safeParse({ ...base, medios }).success).toBe(false);
  });

  it('admite un solo idioma', () => {
    const medios = [{ ruta: 'medios/a.jpg', tipo: 'image/jpeg', alt: { es: 'Captura', en: null } }];
    expect(EsquemaContenido.safeParse({ ...base, medios }).success).toBe(true);
  });
});
