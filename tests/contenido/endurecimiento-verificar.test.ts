import { generateKeyPairSync, sign } from 'node:crypto';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ErrorDeInstantanea,
  MAX_BYTES_ARCHIVO,
  MAX_BYTES_MANIFIESTO,
  verificarInstantanea,
  verificarInstantaneaConBytes,
} from '../../src/lib/contenido/verificar';
import { claves, contenidoDemo, escribirInstantanea } from './ayuda';

async function codigoDe(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (e) {
    expect(e).toBeInstanceOf(ErrorDeInstantanea);
    return (e as ErrorDeInstantanea).codigo;
  }
  throw new Error('se esperaba un ErrorDeInstantanea');
}

describe('clave pública', () => {
  it('rechaza una clave privada Ed25519 usada como pública', async () => {
    const { privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    const pemPrivado = privada.export({ type: 'pkcs8', format: 'pem' }).toString();
    expect(await codigoDe(verificarInstantanea(dir, pemPrivado))).toBe('firma_invalida');
  });

  it('rechaza una firma RSA válida aunque la clave RSA sea la configurada', async () => {
    const { privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const { readFileSync } = await import('node:fs');
    const manifiesto = readFileSync(join(dir, 'manifiesto.json'));
    writeFileSync(join(dir, 'manifiesto.sig'), sign('sha256', manifiesto, rsa.privateKey).toString('base64'));
    const pemRsa = rsa.publicKey.export({ type: 'spki', format: 'pem' }).toString();
    expect(await codigoDe(verificarInstantanea(dir, pemRsa))).toBe('firma_invalida');
  });
});

describe('topes', () => {
  it('rechaza un manifiesto demasiado grande sin verificarlo', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    writeFileSync(join(dir, 'manifiesto.json'), Buffer.alloc(MAX_BYTES_MANIFIESTO + 1, 0x20));
    expect(await codigoDe(verificarInstantanea(dir, publica))).toBe('manifiesto_invalido');
  });

  it('rechaza una firma demasiado grande', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    writeFileSync(join(dir, 'manifiesto.sig'), 'A'.repeat(2000));
    expect(await codigoDe(verificarInstantanea(dir, publica))).toBe('firma_invalida');
  });

  it('rechaza un archivo declarado que supera el tope', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea(
      { 'contenido.json': contenidoDemo(), 'medios/enorme.bin': Buffer.alloc(MAX_BYTES_ARCHIVO + 1) },
      privada,
    );
    expect(await codigoDe(verificarInstantanea(dir, publica))).toBe('hash_no_coincide');
  });
});

describe('mensajes', () => {
  it('un nombre de archivo con salto de línea no parte el mensaje de error', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    writeFileSync(join(dir, 'x\n::error::falso'), 'colado');
    try {
      await verificarInstantanea(dir, publica);
      throw new Error('debió fallar');
    } catch (e) {
      expect((e as ErrorDeInstantanea).codigo).toBe('archivo_no_declarado');
      expect((e as Error).message).not.toMatch(/[\r\n]/);
      expect((e as Error).message.length).toBeLessThan(400);
    }
  });
});

describe('verificarInstantaneaConBytes', () => {
  it('devuelve los bytes verificados de cada archivo declarado', async () => {
    const { publica, privada } = claves();
    const texto = contenidoDemo();
    const dir = escribirInstantanea({ 'contenido.json': texto }, privada);
    const { manifiesto, archivos } = await verificarInstantaneaConBytes(dir, publica);
    expect(manifiesto.esquema).toBe(1);
    expect([...archivos.keys()]).toEqual(['contenido.json']);
    expect(archivos.get('contenido.json')!.toString('utf8')).toBe(texto);
  });
});

describe('mensajes sin ruta', () => {
  it('sin_manifiesto no revela la ruta del directorio', async () => {
    const { publica, privada } = claves();
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, privada);
    rmSync(join(dir, 'manifiesto.sig'));
    try {
      await verificarInstantanea(dir, publica);
      throw new Error('debió fallar');
    } catch (e) {
      expect((e as ErrorDeInstantanea).codigo).toBe('sin_manifiesto');
      expect((e as Error).message).not.toContain(dir);
    }
  });
});
