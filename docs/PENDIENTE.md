# Pendiente

Actualizado el 2026-11-30.

## Resuelto

| Qué | Evidencia | Estado |
| --- | --- | --- |
| Lector de instantánea firmada (firma, hashes, contrato v1, Markdown saneado) | PR #6 | verificado 2026-11-30 |
| Endurecimiento tras auditoría: JSON-LD escapado, solo Ed25519, topes de tamaño, una sola lectura, umbral de fecha, `CONTENIDO_EXIGIR` estricto, mensajes sin rutas | PR #6 | verificado 2026-11-30 |
| Build con una instantánea exportada por el backend real y su clave pública | prueba local de extremo a extremo, 2026-11-30 | verificado 2026-11-30 |

## Queda

| Qué | Dueño | Estado |
| --- | --- | --- |
| Fusionar el PR #6 (publica el sitio) | César | espera decisión |
| Clave pública real en `config/contenido-clave-publica.pem` | sesión portafolio | depende de la clave de producción del backend |
| Flujo que descarga la instantánea publicada y construye con `CONTENIDO_EXIGIR=true`; retiro del build desde Markdown | sesión portafolio | sin empezar |
| Cabecera CSP del sitio | sesión portafolio | sin empezar |
| Uso de `medios[]` y campo `destino` (contrato v2) | sesión portafolio | sin empezar |
| Accesibilidad con axe en claro y oscuro | sesión portafolio | sin verificar |
| Test propio para `MAX_ENTRADAS` y para `CONTENIDO_EXIGIR` desconocido con `CONTENIDO_DIR` definido | sesión portafolio | sin empezar |
| `npx astro check` no está instalado: el chequeo de tipos es `tsc --noEmit` | sesión portafolio | sin verificar |
