/**
 * Serializa JSON-LD para incrustarlo en un `<script type="application/ld+json">`.
 * `JSON.stringify` no escapa `<`: un valor con `</script>` cerraría el bloque.
 * Se sustituyen `<`, `>`, `&` y los separadores de línea Unicode por `\uXXXX`,
 * que sigue siendo JSON equivalente.
 */
export function serializarJsonLd(valor: unknown): string {
  return JSON.stringify(valor).replace(
    /[<>&\u2028\u2029]/g,
    (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'),
  );
}
