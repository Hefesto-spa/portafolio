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
import { createHash, createPublicKey, verify as verificarFirma } from 'node:crypto';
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
  | 'hash_no_coincide'
  | 'archivo_no_declarado'
  | 'contenido_invalido'
  | 'instantanea_antigua';

/** Topes de lectura: se comprueban con `lstat` antes de leer nada. */
export const MAX_BYTES_MANIFIESTO = 65_536;
export const MAX_BYTES_FIRMA = 1_024;
export const MAX_BYTES_ARCHIVO = 8_388_608;
export const MAX_ENTRADAS = 2_000;

/** Ruta o nombre apto para un mensaje: entrecomillado, sin saltos de línea y recortado. */
function citar(texto: string): string {
  return JSON.stringify(texto.slice(0, 200));
}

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

/** Lee un archivo regular acotado: el tamaño se mira con `lstat` antes de leerlo. */
async function leerAcotado(ruta: string, tope: number): Promise<Buffer | 'grande'> {
  const info = await lstat(ruta);
  if (!info.isFile()) throw new Error('no es un archivo regular');
  if (info.size > tope) return 'grande';
  return readFile(ruta);
}

/** Paso 1: el manifiesto y su firma tienen que estar y respetar sus topes. */
async function leerManifiestoYfirma(base: string): Promise<{ manifiesto: Buffer; firma: Buffer }> {
  let manifiesto: Buffer | 'grande';
  let firma: Buffer | 'grande';
  try {
    manifiesto = await leerAcotado(join(base, 'manifiesto.json'), MAX_BYTES_MANIFIESTO);
    firma = await leerAcotado(join(base, 'manifiesto.sig'), MAX_BYTES_FIRMA);
  } catch {
    throw new ErrorDeInstantanea('sin_manifiesto', 'faltan manifiesto.json o manifiesto.sig en el directorio de la instantánea');
  }
  if (manifiesto === 'grande') {
    throw new ErrorDeInstantanea('manifiesto_invalido', `manifiesto.json supera ${MAX_BYTES_MANIFIESTO} bytes`);
  }
  if (firma === 'grande') {
    throw new ErrorDeInstantanea('firma_invalida', `manifiesto.sig supera ${MAX_BYTES_FIRMA} bytes`);
  }
  return { manifiesto, firma };
}

/**
 * Paso 2: la firma cubre los bytes exactos del manifiesto, así que el manifiesto
 * no se interpreta antes de verificarla.
 */
function verificarFirmaManifiesto(manifiesto: Buffer, firma: Buffer, clavePublicaPem: string): void {
  let firmaValida = false;
  try {
    const bytes = Buffer.from(firma.toString('utf8').trim(), 'base64');
    if (clavePublicaPem.includes('PRIVATE KEY')) throw new Error('clave privada');
    const clave = createPublicKey(clavePublicaPem);
    if (clave.asymmetricKeyType !== 'ed25519') throw new Error('la clave no es Ed25519');
    firmaValida = verificarFirma(null, manifiesto, clave, bytes);
  } catch {
    firmaValida = false;
  }
  if (!firmaValida) {
    throw new ErrorDeInstantanea('firma_invalida', 'la firma del manifiesto no valida con la clave pública entregada');
  }
}

/** Pasos 3 y 4: forma del manifiesto y versión del contrato. */
function leerManifiesto(manifiesto: Buffer): Manifiesto {
  let crudo: unknown;
  try {
    crudo = JSON.parse(manifiesto.toString('utf8'));
  } catch {
    throw new ErrorDeInstantanea('manifiesto_invalido', 'manifiesto.json no es JSON válido');
  }

  const parseado = EsquemaManifiesto.safeParse(crudo);
  if (!parseado.success) {
    throw new ErrorDeInstantanea('manifiesto_invalido', 'manifiesto.json no cumple el esquema del contrato');
  }

  if (parseado.data.esquema !== VERSION_ESQUEMA) {
    throw new ErrorDeInstantanea(
      'esquema_incompatible',
      `esquema ${parseado.data.esquema} no compatible con la versión ${VERSION_ESQUEMA}`,
    );
  }

  return parseado.data;
}

/**
 * Paso 5: toda ruta declarada debe quedar dentro del directorio y no ser un
 * enlace simbólico. Se validan todas antes de mirar presencia o contenido: una
 * ruta suelta siempre es ruta_invalida, aunque el archivo tampoco exista.
 */
async function validarRutas(base: string, archivos: Record<string, string>): Promise<void> {
  for (const ruta of Object.keys(archivos)) {
    if ((await resolverRuta(base, ruta)) === null) {
      throw new ErrorDeInstantanea('ruta_invalida', `ruta declarada inválida: ${citar(ruta)}`);
    }
  }
}

/** Paso 6: cada archivo declarado tiene que estar y coincidir con su sha256. Devuelve los bytes verificados. */
async function comprobarArchivos(base: string, archivos: Record<string, string>): Promise<Map<string, Buffer>> {
  const leidos = new Map<string, Buffer>();
  for (const [ruta, hash] of Object.entries(archivos)) {
    const destino = join(base, ruta);
    let info;
    try {
      info = await lstat(destino);
    } catch {
      throw new ErrorDeInstantanea('archivo_faltante', `archivo declarado que no existe: ${citar(ruta)}`);
    }
    if (!info.isFile()) {
      throw new ErrorDeInstantanea('archivo_faltante', `archivo declarado que no es un archivo regular: ${citar(ruta)}`);
    }
    if (info.size > MAX_BYTES_ARCHIVO) {
      throw new ErrorDeInstantanea('hash_no_coincide', `el archivo ${citar(ruta)} supera ${MAX_BYTES_ARCHIVO} bytes`);
    }
    const bytes = await readFile(destino);
    const real = createHash('sha256').update(bytes).digest('hex');
    if (real !== hash) {
      throw new ErrorDeInstantanea('hash_distinto', `el hash de ${citar(ruta)} no coincide con el declarado`);
    }
    leidos.set(ruta, bytes);
  }
  return leidos;
}

/** Paso 7: nada fuera del manifiesto: la instantánea no puede traer archivos de colado. */
async function comprobarSinColados(base: string, archivos: Record<string, string>): Promise<void> {
  const entradas = await readdir(base, { withFileTypes: true, recursive: true });
  if (entradas.length > MAX_ENTRADAS) {
    throw new ErrorDeInstantanea('archivo_no_declarado', `el directorio tiene más de ${MAX_ENTRADAS} entradas`);
  }
  for (const entrada of entradas) {
    if (entrada.isDirectory()) continue;
    const relativa = relative(base, join(entrada.parentPath, entrada.name));
    if (relativa === 'manifiesto.json' || relativa === 'manifiesto.sig') continue;
    if (Object.prototype.hasOwnProperty.call(archivos, relativa)) continue;
    throw new ErrorDeInstantanea('archivo_no_declarado', `archivo presente y no declarado en el manifiesto: ${citar(relativa)}`);
  }
}

/** Verifica y devuelve el manifiesto junto con los bytes ya verificados de cada archivo declarado. */
export async function verificarInstantaneaConBytes(
  dir: string,
  clavePublicaPem: string,
): Promise<{ manifiesto: Manifiesto; archivos: Map<string, Buffer> }> {
  const base = resolve(dir);

  const { manifiesto: manifiestoBytes, firma: firmaBytes } = await leerManifiestoYfirma(base);
  verificarFirmaManifiesto(manifiestoBytes, firmaBytes, clavePublicaPem);
  const manifiesto = leerManifiesto(manifiestoBytes);

  await validarRutas(base, manifiesto.archivos);
  const archivos = await comprobarArchivos(base, manifiesto.archivos);
  await comprobarSinColados(base, manifiesto.archivos);

  return { manifiesto, archivos };
}

/** Verifica y devuelve el manifiesto. Lanza ErrorDeInstantanea; nunca devuelve un resultado parcial. */
export async function verificarInstantanea(dir: string, clavePublicaPem: string): Promise<Manifiesto> {
  return (await verificarInstantaneaConBytes(dir, clavePublicaPem)).manifiesto;
}
