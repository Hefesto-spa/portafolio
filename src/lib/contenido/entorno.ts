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
