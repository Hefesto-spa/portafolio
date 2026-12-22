# Pendiente

Actualizado el 2026-12-21.

## Resuelto

| Qué | Evidencia | Estado |
| --- | --- | --- |
| Lector de instantánea firmada (firma, hashes, contrato v1, Markdown saneado) | PR #6 | verificado 2026-11-30 |
| Endurecimiento tras auditoría: JSON-LD escapado, solo Ed25519, topes de tamaño, una sola lectura, umbral de fecha, `CONTENIDO_EXIGIR` estricto, mensajes sin rutas | PR #6 | verificado 2026-11-30 |
| Build con una instantánea exportada por el backend real y su clave pública | prueba local de extremo a extremo, 2026-11-30 | verificado 2026-11-30 |
| Test propio para `MAX_ENTRADAS` y para `CONTENIDO_EXIGIR` desconocido con `CONTENIDO_DIR` definido | PR #6 (`tests/contenido/exigir.test.ts`, `tests/contenido/verificar.test.ts`) | verificado 2026-12-06 |
| El chequeo de tipos funciona en un clon nuevo (`astro sync` antes de `tsc`) y la CI lo corre | PR #6 (`npm run typecheck` en `quality.yml`) | verificado 2026-12-06 |
| La CI corre la suite de pruebas y el chequeo de tipos en cada PR | PR #6 (`.github/workflows/quality.yml`) | verificado 2026-12-06 |
| Cabecera CSP del sitio (`<meta>` por página y `frame-ancestors` en `_headers`) | `astro.config.mjs`, `scripts/verify-dossier-browser.mjs`, `tests/seo/csp.test.ts` | verificado en local 2026-12-21; la prueba de navegador endurecida, pendiente de CI |
| Accesibilidad con axe (WCAG 2.2 AA) en claro y oscuro, y contraste de los metadatos de caso | PR #18 (`scripts/verify-axe.mjs`) | verificado 2026-12-21 |

## Queda

| Qué | Dueño | Estado |
| --- | --- | --- |
| Clave pública real en `config/contenido-clave-publica.pem` | sesión portafolio | depende de la clave de producción del backend |
| Flujo que descarga la instantánea publicada y construye con `CONTENIDO_EXIGIR=true`; retiro del build desde Markdown | sesión portafolio | sin empezar |
| El contenido del CMS con tablas alineadas, bloques de código (Shiki) o imágenes externas choca con la política CSP; resolver antes de conectarlo | sesión portafolio | sin empezar |
| Uso de `medios[]` y campo `destino` (contrato v2) | sesión portafolio | sin empezar |
| Accesibilidad que axe no cubre: teclado, foco y lector de pantalla | sesión portafolio | sin verificar |
