/**
 * Carga de la instantánea de contenido: verifica la firma y los hashes, y valida
 * `contenido.json` contra el esquema del contrato.
 *
 * `contenido.json` se parsea desde los mismos bytes que se verificaron: no se
 * vuelve a leer del disco (evita una carrera entre la verificación y el uso).
 */
import { EsquemaContenido, type Contenido, type Manifiesto } from './esquema';
import { ErrorDeInstantanea, verificarInstantaneaConBytes } from './verificar';

const RUTA_CONTENIDO = 'contenido.json';

export interface OpcionesDeCarga {
  /** Fecha ISO mínima aceptada para `generado_en` (protección contra reposición). */
  noAnteriorA?: string;
}

/**
 * Verifica la instantánea y devuelve el contenido validado junto con su manifiesto.
 * Además de la firma, exige que el manifiesto y el contenido sean coherentes
 * (fecha y conteo) y, si se pide, que no sea anterior a `noAnteriorA`.
 */
export async function cargarInstantaneaVerificada(
  dir: string,
  clavePublicaPem: string,
  opciones: OpcionesDeCarga = {},
): Promise<{ contenido: Contenido; manifiesto: Manifiesto }> {
  const { manifiesto, archivos } = await verificarInstantaneaConBytes(dir, clavePublicaPem);

  const bytes = archivos.get(RUTA_CONTENIDO);
  if (bytes === undefined) {
    throw new ErrorDeInstantanea('archivo_faltante', `el manifiesto no declara ${RUTA_CONTENIDO}`);
  }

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
  const contenido = parseado.data;

  if (manifiesto.generado_en !== contenido.generado_en) {
    throw new ErrorDeInstantanea('contenido_invalido', 'generado_en del manifiesto no coincide con el del contenido');
  }
  if (manifiesto.conteo.casos !== contenido.casos.length) {
    throw new ErrorDeInstantanea('contenido_invalido', 'conteo.casos del manifiesto no coincide con los casos del contenido');
  }

  if (opciones.noAnteriorA !== undefined) {
    const umbral = Date.parse(opciones.noAnteriorA);
    const generado = Date.parse(manifiesto.generado_en);
    if (Number.isNaN(umbral) || Number.isNaN(generado) || generado < umbral) {
      throw new ErrorDeInstantanea('instantanea_antigua', 'la instantánea es anterior al umbral exigido o el umbral no es una fecha');
    }
  }

  return { contenido, manifiesto };
}

/**
 * Verifica la instantánea y devuelve el contenido validado.
 * Cualquier falla lanza ErrorDeInstantanea con su código: nunca devuelve un
 * resultado parcial ni cae a otro origen de contenido.
 */
export async function cargarInstantanea(dir: string, clavePublicaPem: string): Promise<Contenido> {
  return (await cargarInstantaneaVerificada(dir, clavePublicaPem)).contenido;
}
