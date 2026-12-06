import { describe, expect, it } from 'vitest';
import { debeExigir } from '../../src/lib/contenido/entorno';

describe('debeExigir', () => {
  it.each(['1', 'true', 'TRUE', 'yes', ' 1 ', 'True'])('%j exige', (v) => {
    expect(debeExigir(v)).toBe(true);
  });

  it.each([undefined, '', '   ', '0', 'false', 'no', 'FALSE'])('%j no exige', (v) => {
    expect(debeExigir(v)).toBe(false);
  });

  it.each(['01', 'si', 'on', 'verdadero', '2'])('%j es un valor desconocido y aborta', (v) => {
    expect(() => debeExigir(v)).toThrow(/CONTENIDO_EXIGIR/);
  });

  it('el error no repite el valor recibido', () => {
    try {
      debeExigir('valor-raro-123');
      throw new Error('debió fallar');
    } catch (e) {
      expect((e as Error).message).not.toContain('valor-raro-123');
    }
  });

  it('index.ts usa resolverOrigen y no compara con la cadena exacta', async () => {
    const { readFile } = await import('node:fs/promises');
    const fuente = await readFile('src/lib/contenido/index.ts', 'utf8');
    expect(fuente).toContain('resolverOrigen(');
    expect(fuente).not.toContain("=== '1'");
    expect(fuente).toContain('CONTENIDO_NO_ANTERIOR_A');
  });
});
