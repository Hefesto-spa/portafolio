import { describe, expect, it } from 'vitest';
import { casosDesdeContenido } from '../../src/lib/contenido/casos';
import { EsquemaContenido } from '../../src/lib/contenido/esquema';
import { cargarInstantanea, cargarInstantaneaVerificada } from '../../src/lib/contenido/instantanea';
import { ErrorDeInstantanea } from '../../src/lib/contenido/verificar';
import { casoDemo, claves, contenidoDemo, escribirInstantanea } from './ayuda';

const base = { esquema: 1, generado_en: '2026-11-29T12:00:00Z' };

async function codigoDe(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (e) {
    expect(e).toBeInstanceOf(ErrorDeInstantanea);
    return (e as ErrorDeInstantanea).codigo;
  }
  throw new Error('se esperaba un ErrorDeInstantanea');
}

describe('cargarInstantaneaVerificada', () => {
  it('expone el manifiesto junto al contenido', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    const r = await cargarInstantaneaVerificada(dir, publica);
    expect(r.manifiesto.generado_en).toBe('2026-11-29T12:00:00Z');
    expect(r.contenido.casos).toHaveLength(1);
    expect((await cargarInstantanea(dir, publica)).casos).toHaveLength(1);
  });

  it('rechaza un manifiesto cuya fecha no es la del contenido', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada, { generadoEn: '2026-11-30T00:00:00Z' });
    expect(await codigoDe(cargarInstantaneaVerificada(dir, publica))).toBe('contenido_invalido');
  });

  it('rechaza un conteo que no coincide con los casos', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada, { conteoCasos: 7 });
    expect(await codigoDe(cargarInstantaneaVerificada(dir, publica))).toBe('contenido_invalido');
  });

  it('rechaza una instantánea anterior al umbral y acepta una igual o posterior', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    expect(await codigoDe(cargarInstantaneaVerificada(dir, publica, { noAnteriorA: '2026-11-29T12:00:01Z' }))).toBe(
      'instantanea_antigua',
    );
    await expect(
      cargarInstantaneaVerificada(dir, publica, { noAnteriorA: '2026-11-29T12:00:00Z' }),
    ).resolves.toBeTruthy();
  });

  it('un umbral que no es fecha falla cerrado', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    expect(await codigoDe(cargarInstantaneaVerificada(dir, publica, { noAnteriorA: 'ayer' }))).toBe(
      'instantanea_antigua',
    );
  });
});

describe('esquema acotado', () => {
  const valido = (caso: Record<string, unknown>) =>
    EsquemaContenido.safeParse({ ...base, casos: [{ ...casoDemo, ...caso }] }).success;

  it('rechaza slugs duplicados', () => {
    expect(EsquemaContenido.safeParse({ ...base, casos: [casoDemo, casoDemo] }).success).toBe(false);
  });

  it('rechaza caracteres de control en los campos de una línea', () => {
    expect(valido({ titulo: { es: 'a\nb', en: null } })).toBe(false);
    expect(valido({ resumen: { es: 'a\u2028b', en: null } })).toBe(false);
    expect(valido({ categoria: 'a\u0000b' })).toBe(false);
    expect(valido({ stack: ['ok', 'mal\r'] })).toBe(false);
  });

  it('el cuerpo admite saltos de línea y tabulaciones, no otros controles', () => {
    expect(valido({ cuerpo: { es: 'a\n\tb', en: null } })).toBe(true);
    expect(valido({ cuerpo: { es: 'a\u0007b', en: null } })).toBe(false);
  });

  it('aplica los máximos', () => {
    expect(valido({ titulo: { es: 'x'.repeat(201), en: null } })).toBe(false);
    expect(valido({ resumen: { es: 'x'.repeat(601), en: null } })).toBe(false);
    expect(valido({ categoria: 'x'.repeat(61) })).toBe(false);
    expect(valido({ stack: Array.from({ length: 31 }, (_, i) => `t${i}`) })).toBe(false);
    expect(valido({ cuerpo: { es: 'x'.repeat(200_001), en: null } })).toBe(false);
    const muchos = Array.from({ length: 501 }, (_, i) => ({ ...casoDemo, slug: `caso-${i}` }));
    expect(EsquemaContenido.safeParse({ ...base, casos: muchos }).success).toBe(false);
  });

  it('el caso de demostración sigue siendo válido', () => {
    expect(valido({})).toBe(true);
  });
});

describe('rutas únicas', () => {
  it('ningún par de casos comparte href', () => {
    const contenido = EsquemaContenido.parse({
      ...base,
      casos: [
        casoDemo,
        { ...casoDemo, slug: 'solo-ingles', titulo: { es: null, en: 'Only' }, cuerpo: { es: null, en: 'Body' } },
      ],
    });
    const hrefs = casosDesdeContenido(contenido).map((c) => c.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});
