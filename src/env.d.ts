// El contenido del sitio (CONTENIDO_DIR, CONTENIDO_CLAVE_PUBLICA, CONTENIDO_EXIGIR)
// se lee de process.env durante el build y no de import.meta.env: la clave pública
// del contrato no debe viajar al cliente. Ver src/lib/contenido/index.ts.
