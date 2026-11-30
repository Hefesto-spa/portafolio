import { describe, expect, it, vi } from 'vitest';

const lecturas: string[] = [];

vi.mock('node:fs/promises', async (importOriginal) => {
  const real = await importOriginal<typeof import('node:fs/promises')>();
  const readFile = ((ruta: unknown, ...resto: unknown[]) => {
    lecturas.push(String(ruta));
    return (real.readFile as (...a: unknown[]) => unknown)(ruta, ...resto);
  }) as typeof real.readFile;
  return { ...real, readFile, default: { ...real, readFile } };
});

describe('lectura única', () => {
  it('contenido.json se lee una sola vez: lo que se verifica es lo que se usa', async () => {
    const { claves, contenidoDemo, escribirInstantanea } = await import('./ayuda');
    const { cargarInstantaneaVerificada } = await import('../../src/lib/contenido/instantanea');
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);

    lecturas.length = 0;
    await cargarInstantaneaVerificada(dir, publica);

    expect(lecturas.filter((r) => r.endsWith('contenido.json'))).toHaveLength(1);
  });
});
