import { describe, expect, it } from 'vitest';
import { resolverOrigen } from '../../src/lib/contenido/entorno';

describe('resolverOrigen', () => {
  it('con CONTENIDO_DIR usa la instantánea', () => {
    expect(resolverOrigen({ CONTENIDO_DIR: '/tmp/inst' })).toEqual({ tipo: 'instantanea', dir: '/tmp/inst' });
  });

  it('sin CONTENIDO_DIR usa el respaldo local', () => {
    expect(resolverOrigen({})).toEqual({ tipo: 'local' });
  });

  it('sin CONTENIDO_DIR y con CONTENIDO_EXIGIR activo no hay contenido', () => {
    expect(resolverOrigen({ CONTENIDO_EXIGIR: 'true' })).toEqual({ tipo: 'exigida' });
  });

  it('un CONTENIDO_DIR vacío cuenta como que no hay instantánea', () => {
    expect(resolverOrigen({ CONTENIDO_DIR: '   ' })).toEqual({ tipo: 'local' });
  });

  it('un valor desconocido de CONTENIDO_EXIGIR aborta aunque haya instantánea', () => {
    expect(() => resolverOrigen({ CONTENIDO_DIR: '/tmp/inst', CONTENIDO_EXIGIR: 'quizas' })).toThrow(
      /CONTENIDO_EXIGIR/,
    );
  });

  it('un valor desconocido de CONTENIDO_EXIGIR aborta también sin instantánea', () => {
    expect(() => resolverOrigen({ CONTENIDO_EXIGIR: 'quizas' })).toThrow(/CONTENIDO_EXIGIR/);
  });

  it('el error no repite el valor recibido', () => {
    try {
      resolverOrigen({ CONTENIDO_DIR: '/tmp/inst', CONTENIDO_EXIGIR: 'valor-raro-123' });
      throw new Error('debió fallar');
    } catch (e) {
      expect((e as Error).message).not.toContain('valor-raro-123');
    }
  });

  it('index.ts usa resolverOrigen y no decide el origen por su cuenta', async () => {
    const { readFile } = await import('node:fs/promises');
    const fuente = await readFile('src/lib/contenido/index.ts', 'utf8');
    expect(fuente).toContain('resolverOrigen(');
    expect(fuente).not.toContain('debeExigir(');
  });
});
