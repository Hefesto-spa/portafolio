import { describe, expect, it } from 'vitest';
import { cargarInstantanea } from '../../src/lib/contenido/instantanea';
import { ErrorDeInstantanea } from '../../src/lib/contenido/verificar';
import { claves, contenidoDemo, escribirInstantanea } from './ayuda';

describe('cargarInstantanea', () => {
  const k = claves();

  it('devuelve el contenido validado', async () => {
    const dir = escribirInstantanea({ 'contenido.json': contenidoDemo() }, k.privada);
    const c = await cargarInstantanea(dir, k.publica);
    expect(c.casos).toHaveLength(1);
    expect(c.casos[0].titulo.en).toBe('Demo title');
  });

  it('contenido firmado pero con forma inválida → contenido_invalido', async () => {
    const malo = JSON.stringify({ esquema: 1, generado_en: '2026-11-29T12:00:00Z', casos: [{ slug: 'X' }] });
    const dir = escribirInstantanea({ 'contenido.json': malo }, k.privada);
    await expect(cargarInstantanea(dir, k.publica)).rejects.toMatchObject({ codigo: 'contenido_invalido' });
  });

  it('sin contenido.json declarado → archivo_faltante', async () => {
    const dir = escribirInstantanea({ 'medios/a.jpg': Buffer.from([1]) }, k.privada);
    await expect(cargarInstantanea(dir, k.publica)).rejects.toBeInstanceOf(ErrorDeInstantanea);
    await expect(cargarInstantanea(dir, k.publica)).rejects.toMatchObject({ codigo: 'archivo_faltante' });
  });

  it('no valida el contenido si la firma falla', async () => {
    const dir = escribirInstantanea({ 'contenido.json': 'no es json' }, claves().privada);
    await expect(cargarInstantanea(dir, k.publica)).rejects.toMatchObject({ codigo: 'firma_invalida' });
  });
});
