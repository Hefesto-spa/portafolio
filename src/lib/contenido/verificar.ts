/**
 * Verificación de una instantánea de contenido firmada.
 *
 * La instantánea es un directorio con `manifiesto.json`, `manifiesto.sig` y los
 * archivos declarados en el manifiesto. El manifiesto se firma con Ed25519 sobre
 * sus bytes exactos: por eso **no se interpreta antes de verificar la firma**.
 *
 * Orden de comprobaciones (cada una corta con su código):
 *   1. sin manifiesto o sin firma          → sin_manifiesto
 *   2. firma inválida o clave ilegible     → firma_invalida
 *   3. JSON o forma inválidos               → manifiesto_invalido
 *   4. versión de esquema distinta de 1     → esquema_incompatible
 *   5. ruta suelta del directorio o symlink → ruta_invalida
 *   6. archivo declarado que falta o cambia → archivo_faltante / hash_distinto
 *   7. archivo presente y no declarado      → archivo_no_declarado
 */
import { createHash, verify as verificarFirma } from 'node:crypto';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { EsquemaManifiesto, VERSION_ESQUEMA, type Manifiesto } from './esquema';

export type CodigoDeError =
  | 'sin_manifiesto'
  | 'firma_invalida'
  | 'manifiesto_invalido'
  | 'esquema_incompatible'
  | 'ruta_invalida'
  | 'archivo_faltante'
  | 'hash_distinto'
  | 'archivo_no_declarado'
  | 'contenido_invalido';

/** Error de verificación con un código estable (para CI y para el mensaje del build). */
export class ErrorDeInstantanea extends Error {
  readonly codigo: CodigoDeError;

  constructor(codigo: CodigoDeError, mensaje?: string) {
    super(mensaje ?? `error de instantánea: ${codigo}`);
    this.name = 'ErrorDeInstantanea';
    this.codigo = codigo;
  }
}

/**
 * Resuelve una ruta declarada dentro del directorio de la instantánea.
 * Devuelve `null` si la ruta se sale del directorio o si algún tramo es un
 * enlace simbólico: los enlaces simbólicos no se siguen.
 */
async function resolverRuta(base: string, ruta: string): Promise<string | null> {
  if (ruta.length === 0) return null;
  if (ruta.includes('\\')) return null;
  if (ruta.startsWith('/') || isAbsolute(ruta)) return null;

  const segmentos = ruta.split('/');
  if (segmentos.some((s) => s === '' || s === '.' || s === '..')) return null;

  const destino = resolve(base, ruta);
  if (destino !== base && !destino.startsWith(base + sep)) return null;

  let actual = base;
  for (const segmento of segmentos) {
    actual = join(actual, segmento);
    try {
      const info = await lstat(actual);
      if (info.isSymbolicLink()) return null;
    } catch {
      // No existe: lo reporta la comprobación de presencia del archivo.
      break;
    }
  }

  return destino;
}

/** Verifica y devuelve el manifiesto. Lanza ErrorDeInstantanea; nunca devuelve un resultado parcial. */
export async function verificarInstantanea(dir: string, clavePublicaPem: string): Promise<Manifiesto> {
  const base = resolve(dir);

  let manifiestoBytes: Buffer;
  let firmaBytes: Buffer;
  try {
    manifiestoBytes = await readFile(join(base, 'manifiesto.json'));
    firmaBytes = await readFile(join(base, 'manifiesto.sig'));
  } catch {
    throw new ErrorDeInstantanea('sin_manifiesto', `faltan manifiesto.json o manifiesto.sig en ${base}`);
  }

  // La firma cubre los bytes exactos del manifiesto: no se parsea antes de verificar.
  let firmaValida = false;
  try {
    const firma = Buffer.from(firmaBytes.toString('utf8').trim(), 'base64');
    firmaValida = verificarFirma(null, manifiestoBytes, clavePublicaPem, firma);
  } catch {
    firmaValida = false;
  }
  if (!firmaValida) {
    throw new ErrorDeInstantanea('firma_invalida', 'la firma del manifiesto no valida con la clave pública entregada');
  }

  let crudo: unknown;
  try {
    crudo = JSON.parse(manifiestoBytes.toString('utf8'));
  } catch {
    throw new ErrorDeInstantanea('manifiesto_invalido', 'manifiesto.json no es JSON válido');
  }

  const parseado = EsquemaManifiesto.safeParse(crudo);
  if (!parseado.success) {
    throw new ErrorDeInstantanea('manifiesto_invalido', 'manifiesto.json no cumple el esquema del contrato');
  }
  const manifiesto = parseado.data;

  if (manifiesto.esquema !== VERSION_ESQUEMA) {
    throw new ErrorDeInstantanea(
      'esquema_incompatible',
      `esquema ${manifiesto.esquema} no compatible con la versión ${VERSION_ESQUEMA}`,
    );
  }

  // Todas las rutas se validan antes de mirar presencia o contenido: una ruta
  // suelta siempre es ruta_invalida, aunque el archivo tampoco exista.
  for (const ruta of Object.keys(manifiesto.archivos)) {
    if ((await resolverRuta(base, ruta)) === null) {
      throw new ErrorDeInstantanea('ruta_invalida', `ruta declarada inválida: ${ruta}`);
    }
  }

  for (const [ruta, hash] of Object.entries(manifiesto.archivos)) {
    const destino = join(base, ruta);
    let info;
    try {
      info = await lstat(destino);
    } catch {
      throw new ErrorDeInstantanea('archivo_faltante', `archivo declarado que no existe: ${ruta}`);
    }
    if (!info.isFile()) {
      throw new ErrorDeInstantanea('archivo_faltante', `archivo declarado que no es un archivo regular: ${ruta}`);
    }
    const bytes = await readFile(destino);
    const real = createHash('sha256').update(bytes).digest('hex');
    if (real !== hash) {
      throw new ErrorDeInstantanea('hash_distinto', `el hash de ${ruta} no coincide con el declarado`);
    }
  }

  // Nada fuera del manifiesto: la instantánea no puede traer archivos de colado.
  const entradas = await readdir(base, { withFileTypes: true, recursive: true });
  for (const entrada of entradas) {
    if (entrada.isDirectory()) continue;
    const padre = entrada.parentPath;
    const relativa = relative(base, join(padre, entrada.name));
    if (relativa === 'manifiesto.json' || relativa === 'manifiesto.sig') continue;
    if (Object.prototype.hasOwnProperty.call(manifiesto.archivos, relativa)) continue;
    throw new ErrorDeInstantanea('archivo_no_declarado', `archivo presente y no declarado en el manifiesto: ${relativa}`);
  }

  return manifiesto;
}
