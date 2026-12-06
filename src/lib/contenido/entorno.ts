/**
 * Interpretación estricta de `CONTENIDO_EXIGIR`: un valor desconocido aborta en
 * lugar de caer en silencio al respaldo local (fallo abierto).
 */
export function debeExigir(valor: string | undefined): boolean {
  const v = (valor ?? '').trim().toLowerCase();
  if (v === '' || v === '0' || v === 'false' || v === 'no') return false;
  if (v === '1' || v === 'true' || v === 'yes') return true;
  throw new Error('[contenido] CONTENIDO_EXIGIR tiene un valor desconocido: use 1/true/yes o 0/false/no.');
}

/** De dónde sale el contenido del build. */
export type OrigenDeContenido =
  /** Hay instantánea configurada: el contenido viene de ahí. */
  | { tipo: 'instantanea'; dir: string }
  /** No hay instantánea y se exige una: el build no tiene contenido. */
  | { tipo: 'exigida' }
  /** Sin instantánea: se usa el respaldo local en Markdown. */
  | { tipo: 'local' };

/**
 * Decide el origen del contenido.
 *
 * `CONTENIDO_EXIGIR` se interpreta **siempre**, incluso con `CONTENIDO_DIR`
 * definido: un valor desconocido aborta el build en lugar de dejar pasar una
 * instantánea con una configuración que nadie quiso.
 */
export function resolverOrigen(env: Record<string, string | undefined>): OrigenDeContenido {
  const exigir = debeExigir(env.CONTENIDO_EXIGIR);
  const dir = (env.CONTENIDO_DIR ?? '').trim();
  if (dir !== '') return { tipo: 'instantanea', dir };
  if (exigir) return { tipo: 'exigida' };
  return { tipo: 'local' };
}
