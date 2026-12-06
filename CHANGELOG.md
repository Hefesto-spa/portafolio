# Changelog

## Sin publicar (PR #6)

### Añadido
- Lector de instantánea de contenido firmada con Ed25519: los casos pueden venir de un directorio verificado
  (`CONTENIDO_DIR`) en vez de los Markdown del repositorio.
- Variables `CONTENIDO_CLAVE_PUBLICA`, `CONTENIDO_EXIGIR` y `CONTENIDO_NO_ANTERIOR_A`.
- `scripts/instantanea-demo.mjs` para generar una instantánea de demostración.
- TypeScript como dependencia de desarrollo y script `npm run typecheck`.

### Seguridad
- El JSON-LD se serializa escapado: un texto del contenido ya no puede cerrar el bloque `<script>`.
- Solo se aceptan claves Ed25519; topes de tamaño y de cantidad de archivos en la instantánea.
- Lo verificado y lo usado son los mismos bytes; se puede rechazar una instantánea anterior a una fecha.
- `CONTENIDO_EXIGIR` con un valor desconocido aborta el build.
- Los mensajes de error no muestran rutas del sistema de archivos.

### Documentación
- README real del proyecto, `docs/PENDIENTE.md` y este archivo.
