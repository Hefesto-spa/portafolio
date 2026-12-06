import { rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ErrorDeInstantanea, MAX_ENTRADAS, verificarInstantanea } from '../../src/lib/contenido/verificar';
import { claves, contenidoDemo, escribirInstantanea } from './ayuda';

async function codigo(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (e) {
    expect(e).toBeInstanceOf(ErrorDeInstantanea);
    return (e as ErrorDeInstantanea).codigo;
  }
  return 'sin_error';
}

describe('verificarInstantanea', () => {
  const k = claves();
  const archivos = { 'contenido.json': contenidoDemo(), 'medios/a.jpg': Buffer.from([1, 2, 3]) };

  it('acepta una instantánea íntegra y devuelve el manifiesto', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    const m = await verificarInstantanea(dir, k.publica);
    expect(Object.keys(m.archivos).sort()).toEqual(['contenido.json', 'medios/a.jpg']);
  });

  it('sin firma → sin_manifiesto', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    rmSync(join(dir, 'manifiesto.sig'));
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('sin_manifiesto');
  });

  it('firmada con otra clave → firma_invalida', async () => {
    const dir = escribirInstantanea(archivos, claves().privada);
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('firma_invalida');
  });

  it('manifiesto alterado tras firmar → firma_invalida', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    writeFileSync(join(dir, 'manifiesto.json'), '{"esquema":1}');
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('firma_invalida');
  });

  it('clave pública ilegible → firma_invalida', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    expect(await codigo(verificarInstantanea(dir, 'no es un PEM'))).toBe('firma_invalida');
  });

  it('esquema distinto → esquema_incompatible', async () => {
    const dir = escribirInstantanea(archivos, k.privada, { esquema: 2 });
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('esquema_incompatible');
  });

  it('contenido alterado → hash_distinto', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    writeFileSync(join(dir, 'contenido.json'), contenidoDemo({ casos: [] }));
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('hash_distinto');
  });

  it('archivo declarado que no existe → archivo_faltante', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    rmSync(join(dir, 'medios/a.jpg'));
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('archivo_faltante');
  });

  it.each(['../fuera.txt', '/etc/hostname', 'medios/../../x', 'medios\\x'])(
    'ruta %s en el manifiesto → ruta_invalida',
    async (ruta) => {
      const dir = escribirInstantanea(archivos, k.privada, { archivosManifiesto: { [ruta]: 'a'.repeat(64) } });
      expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('ruta_invalida');
    },
  );

  it('enlace simbólico declarado → ruta_invalida', async () => {
    const dir = escribirInstantanea(archivos, k.privada, { archivosManifiesto: { 'medios/enlace': 'a'.repeat(64) } });
    symlinkSync('/etc/hostname', join(dir, 'medios/enlace'));
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('ruta_invalida');
  });

  it('archivo presente y no declarado → archivo_no_declarado', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    writeFileSync(join(dir, 'medios/colado.jpg'), 'x');
    expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('archivo_no_declarado');
  });

  it('un directorio con más de MAX_ENTRADAS entradas → archivo_no_declarado', async () => {
    const dir = escribirInstantanea(archivos, k.privada);
    // El tope se comprueba antes de mirar los colados: un directorio enorme se
    // rechaza aunque todos sus archivos esten declarados.
    for (let i = 0; i < MAX_ENTRADAS; i += 1) {
      writeFileSync(join(dir, `colado-${i}.txt`), 'x');
    }
    try {
      expect(await codigo(verificarInstantanea(dir, k.publica))).toBe('archivo_no_declarado');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
