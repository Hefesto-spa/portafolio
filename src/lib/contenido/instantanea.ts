/**
 * Carga de la instantánea de contenido: verifica la firma y los hashes, y valida
 * `contenido.json` contra el esquema del contrato.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { EsquemaContenido, type Contenido } from './esquema';
import { ErrorDeInstantanea, verificarInstantanea } from './verificar';

const RUTA_CONTENIDO = 'contenido.json';

/**
 * Verifica la instantánea y devuelve el contenido validado.
 * Cualquier falla lanza ErrorDeInstantanea con su código: nunca devuelve un
 * resultado parcial ni cae a otro origen de contenido.
 */
export async function cargarInstantanea(dir: string, clavePublicaPem: string): Promise<Contenido> {
  const manifiesto = await verificarInstantanea(dir, clavePublicaPem);

  if (!Object.prototype.hasOwnProperty.call(manifiesto.archivos, RUTA_CONTENIDO)) {
    throw new ErrorDeInstantanea('archivo_faltante', `el manifiesto no declara ${RUTA_CONTENIDO}`);
  }

  const bytes = await readFile(join(dir, RUTA_CONTENIDO));

  let crudo: unknown;
  try {
    crudo = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new ErrorDeInstantanea('contenido_invalido', `${RUTA_CONTENIDO} no es JSON válido`);
  }

  const parseado = EsquemaContenido.safeParse(crudo);
  if (!parseado.success) {
    throw new ErrorDeInstantanea('contenido_invalido', `${RUTA_CONTENIDO} no cumple el esquema del contrato`);
  }

  return parseado.data;
}
