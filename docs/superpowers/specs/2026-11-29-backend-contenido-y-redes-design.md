# Portafolio: backend de contenido tras VPN y publicación en redes — diseño

- **Fecha:** 2026-11-29 · **Origen:** `~/Dev/reports/personal/orden-portafolio-20261129.md` (César, vía dev-ec)
- **Entidad:** personal (cuenta `buguenocesar92`). Nada de Graneros ni de muni-kit entra aquí.
- **Estado:** diseño escrito sin ronda de preguntas (César pidió no esperar confirmación). Las decisiones marcadas
  **[criterio del arquitecto]** son mías y César puede revertirlas; las marcadas **[César]** vienen de la orden.
- **Continúa, no reemplaza:** `docs/HANDOFF-MAESTRO-ECOSISTEMA.md` (29-oct). Se conserva lo decidido allí: Astro
  estático en Cloudflare Pages, contenido leído en el build con Bearer de solo lectura, respaldo en Markdown local,
  reconstrucción disparada por el backend, panel solo por VPN.
- **Dos cambios respecto del handoff, ambos deliberados:** (1) el respaldo en Markdown deja de usarse en el
  despliegue de producción y queda para desarrollo local, porque con contenido real en el backend un build de
  respaldo publicaría contenido viejo (§6.2); (2) el contrato de `cms.ts` cambia: el cuerpo viaja como Markdown
  (`cuerpo`) y no como `body_html`, y el idioma pasa de un registro por idioma a campos bilingües (§7).

## 1. Intención

César quiere que su portafolio (`cesarbugueno.dev`) deje de ser contenido escrito a mano en el repo y pase a ser una
vitrina viva: lo que construye (releases, hitos) se convierte, con ayuda de IA, en entradas del sitio y en
publicaciones de LinkedIn e Instagram que él aprueba con un clic. El backend que lo gobierna no debe ser alcanzable
desde internet.

## 2. Metas, no-metas y anti-metas

**Metas**
1. Backend Laravel + Filament accesible solo por VPN, un único usuario (César) con MFA. **[César]**
2. Proyectos, publicaciones, medios, casos y CV editables en Filament y reflejados en el sitio estático. **[César]**
3. Cola de publicaciones para LinkedIn (perfil personal) e Instagram (cuenta profesional), con programación y
   aprobación de un clic. **[César]**
4. Borradores generados desde repos, releases, CHANGELOG e hitos: texto bilingüe, capturas, GIF y video. **[César]**
5. Skill de Claude Code + servidor MCP para leer la cola, sugerir qué publicar y crear borradores. **[César]**

**No-metas (v1)**
- Otras redes (X, YouTube, TikTok, Facebook), métricas de alcance, respuestas a comentarios, publicidad.
- Multiusuario, roles, clientes. Es una herramienta de una persona.
- Integrar `demo-engine` (ver §11).
- Rediseñar el sitio Astro: solo se agregan las rutas que el contenido nuevo necesita.

**Anti-metas (si pasa, el proyecto falló aunque funcione)**
- Que se publique una pantalla, dato o video de la Municipalidad de Graneros o de un cliente sin autorización escrita.
- Que el panel, la API o un token queden expuestos a internet.
- Que un fallo del backend rompa o vacíe el sitio público.
- Que una publicación salga duplicada, o salga sin que César la haya aprobado donde la aprobación es obligatoria.

## 3. Lo que hay hoy (verificado el 29-nov)

| Hecho | Fuente |
|---|---|
| Sitio Astro 7 + React 19 estático; casos desde `src/lib/cms.ts`, que consulta `FILAMENT_API_URL` y cae a `src/content/cases/*.md` | `src/lib/cms.ts` |
| `deploy.yml` corre en runner de GitHub, despliega a Cloudflare Pages **y** a GitHub Pages; escucha `repository_dispatch: cms-updated` | `.github/workflows/deploy.yml` |
| El repo es **público**. El CI del Xeon no sirve repos públicos por diseño | `~/Dev/scripts/ci-xeon-personal/despachador.sh:348` |
| `hefesto-scaffold` (`origin/develop`) ya trae: `EnsureVpnOrTunnelAccess`, API automática de solo lectura sobre los Resources de Filament (`/api/v1/schema`, `/api/v1/resources/{recurso}`), `HeadlessApiToken` con alcances e IPs, observador + `CloudflareGitRebuilder` con espera, `hefesto:api-token` | informe del scaffold |
| En `develop`: `HEFESTO_ADMIN_VPN_ONLY=true` por omisión, `allowed_resources` cerrado por omisión, CIDR por omisión solo Tailscale | ídem |
| MFA del scaffold: código por correo, sin TOTP. No genera servidor MCP. No hay nada de redes sociales | ídem |
| `infra-contabo`: `solo_vpn` es un 404 en Caddy sin ensayar; respaldos apagados; «nada de esto se aplicó todavía»; `hefesto desplegar` es solo spec; VPN WireGuard (Tailscale dado de baja allí) | `docs/lista-produccion-hefesto.md:8` y otros |
| El checkout principal del portafolio tiene cambios ajenos sin commitear y está 2 commits detrás de `origin/main` | `git status` |

## 4. Hallazgos de las APIs que condicionan el diseño

Documentación oficial consultada el 29-nov-2026. Lo marcado «por probar» se resuelve en la fase 0 (§13).

### LinkedIn
- Productos de autoservicio, sin revisión: «Sign In with LinkedIn using OpenID Connect» y «Share on LinkedIn».
  Alcances `openid profile email w_member_social`. Crear la app exige asociarla a una Página de LinkedIn.
- Publicar: `POST https://api.linkedin.com/rest/posts` con `Linkedin-Version: 202611` y
  `X-Restli-Protocol-Version: 2.0.0`. Cada versión mensual vive al menos un año: hay que subirla una vez al año.
  La guía de «Share on LinkedIn» aún documenta el antiguo `/v2/ugcPosts`. **Por probar:** que el token de autoservicio
  funcione en `/rest/posts`; si no, el adaptador usa `ugcPosts`.
- Medios: Images API (JPG, PNG, **GIF** hasta 250 cuadros), Videos API (MP4, 3 s–30 min, hasta 500 MB, partes de
  4 MB), Documents API (PDF). Con `w_member_social` no se puede consultar el estado de procesamiento de una imagen.
- Token de acceso: **60 días y sin refresh token** (el refresco es solo para socios aprobados). César debe
  reautorizar cada ~60 días con un clic. Vencimiento consultable en `/oauth/v2/introspectToken`.
- Autor: `urn:li:person:{sub}`, con `sub` de `GET /v2/userinfo`.
- Límites: 150 solicitudes por miembro y día.
- **Términos de uso de la API, §3.1: prohíben «automatizar la publicación» en LinkedIn.** El acuerdo de usuario
  §8.2 prohíbe métodos automatizados no autorizados para publicar. Consecuencia de diseño en §8.

### Instagram
- Variante elegida: **Instagram API con Facebook Login** (cuenta profesional ligada a una Página, host
  `graph.facebook.com`), como pide la orden. Permisos `instagram_basic`, `instagram_content_publish`,
  `pages_show_list`, `pages_read_engagement`. Es además la única variante con subida reanudable.
- App usada solo por su dueño: acceso estándar, sin revisión de app ni verificación de negocio. **Por probar:** que
  lo publicado con la app en modo desarrollo sea visible al público; si no, pasar la app a «Live» (pide URL de
  política de privacidad).
- Flujo: crear contenedor (`POST /{ig-id}/media`) → sondear `status_code` (1/min, máx. 5 min) → `media_publish`.
  Carrusel hasta 20 ítems. Reels por `media_type=REELS`. Un contenedor expira a las 24 h.
- **Meta descarga el medio desde una URL pública.** Alternativa oficial: subida reanudable a
  `rupload.facebook.com` (solo salida HTTPS), documentada para video. **Por probar:** si sirve para imágenes.
- Imagen: **solo JPEG**, ≤ 8 MB, relación 4:5 a 1.91:1. Reel: MP4/MOV H.264 + AAC, 3 s–15 min, ≤ 300 MB, 9:16
  recomendado. **No hay GIF:** se convierte a MP4 y sale como Reel.
- Límite: la documentación se contradice (50 o 100 publicaciones en 24 h); se lee el valor real en
  `content_publishing_limit`.
- Tokens: usuario de larga duración ~60 días; el **token de Página** derivado de él no vence. Se vigila con
  `debug_token`. Meta puede suspender una app sin uso durante 28 días.
- IA: `is_ai_generated=true` en el contenedor aplica la etiqueta «AI info».
- Graph API vigente: v27.0. Versión fijada en configuración.

## 5. Enfoques considerados

**A. Backend en el Xeon, dentro de Tailscale — elegido [criterio del arquitecto].**
Proyecto generado con `hefesto-scaffold`, levantado con Docker Compose en el Xeon y escuchando solo en la interfaz
de Tailscale. El generador de contenido necesita los repos locales, `gh` y Playwright, que ya viven en el Xeon; el
runner de CI que construye el sitio también. Todo queda en una sola red y sin infraestructura nueva. Costo: depende
de que el Xeon esté encendido; una publicación programada durante una caída sale tarde (§8 define la tolerancia).

**B. Isla `solo_vpn` en Contabo.** Siempre encendida, pero hoy el bloque `solo_vpn` no está ensayado, los
respaldos están apagados, el comando de despliegue no existe y una isla sin secretos bloquea el `apply` de todas.
Además el generador seguiría en el Xeon y habría que unir dos redes (WireGuard y Tailscale). Queda como **destino
de graduación**: el compose es portable y el paso es de configuración cuando Contabo esté listo.

**C. Sin backend: contenido en Markdown en el repo y scripts para las redes.** Lo más barato, pero no cumple
«editable en Filament», ni cola con aprobación, ni custodia cifrada de tokens. Descartado.

## 6. Arquitectura

```
                    Tailscale (Xeon)                              Internet
 ┌──────────────────────────────────────────────────┐
 │ portafolio-backend (Laravel 13 + Filament 5)      │──salida HTTPS──▶ api.linkedin.com
 │  · /admin  (VPN + MFA)                            │──salida HTTPS──▶ graph.facebook.com / rupload
 │  · exporta instantánea firmada del contenido      │──salida HTTPS──▶ R2 privado (instantánea, respaldos)
 │  · /api/v1/ingesta (solo el generador local)      │──salida HTTPS──▶ R2 público efímero (medios de Instagram)
 │  · /mcp    (Bearer con alcance mcp)               │──salida HTTPS──▶ api.github.com (dispatch)
 │  · Postgres · Redis/Horizon · scheduler           │
 │                                                   │
 │ generador (proceso del Xeon, fuera del contenedor)│
 │  · lee repos permitidos, gh, Playwright, ffmpeg   │
 │                                                   │
 │ runner CI del Xeon (repo PRIVADO portafolio-backend)
 │  · checkout de buguenocesar92/portafolio@main     │
 │  · descarga la instantánea de R2, verifica firma  │
 │  · astro build                                    │──wrangler──▶ Cloudflare Pages ──▶ visitantes
 └──────────────────────────────────────────────────┘
```

No hay API pública ni túnel de Cloudflare, y **el build no habla con el backend**: lee una instantánea.

**Por qué instantánea y no «el runner lee por la VPN» (cambio respecto de la orden, verificado el 29-nov).** Las VMs
de CI del Xeon usan red de usuario de QEMU y una tabla nftables (`ci-xeon/instalar-host.sh:81-106`) les rechaza a
propósito todo destino privado, incluido `100.64.0.0/10` (Tailscale) y el propio host; la instalación incluso lo
prueba. Es una barrera de seguridad deliberada y compartida con el CI municipal: no se abre una excepción para
esto. La instantánea da además un perímetro mejor: el backend no expone ninguna ruta de lectura de contenido.

### 6.1 Repos
- **`buguenocesar92/portafolio-backend` (nuevo, privado):** proyecto generado con
  `php bin/scaffold new "Portafolio Backend" <destino> --shared=hefesto --frontend=livewire --db=postgres --no-up`
  desde `origin/develop` del scaffold. `livewire` es el mínimo que existe (panel + landing Blade); la landing se
  desactiva (404). Postgres por la regla vigente de Hefesto. Inscrito en el CI personal del Xeon (`CI_REPOS`,
  `RUNNER_CI=xeon`).
- **`buguenocesar92/portafolio` (existente, público):** cliente de contenido ampliado y rutas nuevas. Deja de
  desplegarse a sí mismo.
- **Skill** `portafolio-publicar` en `~/.claude/skills/` (config personal).

La identidad visual del panel es la del scaffold (Hefesto) **[criterio del arquitecto]**: solo César lo ve y no
justifica una entidad nueva.

### 6.2 Un solo desplegador
Hoy un push a `main` del repo público construye sin acceso al backend y publicaría el contenido de respaldo,
pisando el contenido real. Regla: **solo el workflow `publicar-sitio.yml` del repo privado despliega.**
- Se dispara por: (a) `repository_dispatch` del backend al cambiar contenido publicado (el `CloudflareGitRebuilder`
  del scaffold, apuntado al repo privado, con su espera de 60 s); (b) una tarea programada del backend que consulta
  cada 5 min el SHA de `main` del repo público (API pública, sin token) y dispara si cambió; (c) a mano.
- Hace checkout **solo de `main`** del repo público, nunca de un PR ni de un fork: código público sin revisar no
  corre en el Xeon.
- En el repo público se elimina `deploy.yml` (Cloudflare y GitHub Pages) y queda `quality.yml` en runners de
  GitHub. Ningún secreto vive en el repo público.
- César desactiva los despliegues automáticos por Git del proyecto `cesarbugueno-dev` en Cloudflare Pages (§14).
- **Instantánea.** Al cambiar contenido publicado (con la espera de 60 s), el backend escribe en un bucket
  **privado** de R2 `instantaneas/<fecha>-<hash>/` con `contenido.json` (todo lo publicado, ya validado), los medios
  del sitio y `manifiesto.json` (versión del esquema, conteo por recurso, hash de cada archivo, fecha), firmado con
  Ed25519. La clave privada vive solo en el backend; la pública va commiteada en el repo del sitio. Un puntero
  `actual.json` firmado indica la instantánea vigente. Se conservan las 30 últimas.
- **Compuerta de contenido:** el build falla y no despliega si falta la instantánea, la firma o un hash no
  verifican, la versión del esquema no es la esperada, la validación con Zod falla, o la fecha del manifiesto es
  anterior a la del último despliegue (protege contra reponer una instantánea vieja). El respaldo en Markdown
  queda solo para desarrollo local.
- **Aislamiento del build.** El código de `main` y sus dependencias npm son código de terceros: (1)
  `npm ci --ignore-scripts` con el lockfile; (2) dos jobs: *construir* (credencial de R2 de **solo lectura** del
  prefijo `instantaneas/`, sin token de Cloudflare) y *desplegar* (recibe solo `dist/` como artefacto, tiene el
  token de Cloudflare, no instala `node_modules`). Ninguno de los dos puede alcanzar el backend.
- El sondeo del SHA usa un token de GitHub de solo lectura de contenido del repo público (sin token el límite es
  de 60 consultas por hora). Un push a `main` solo llega por PR revisado por César.
- `dossier-preview.yml` se conserva en runners de GitHub, sin secretos.

### 6.3 Seguridad del perímetro
- El contenedor publica su puerto **solo en la IP de Tailscale del Xeon** (no en `0.0.0.0`), y además
  `HEFESTO_ADMIN_VPN_ONLY=true` y `HEFESTO_API_REQUIRE_TUNNEL_OR_VPN=true`. Dos candados independientes.
- HTTPS con certificado de Tailscale (`tailscale cert`) sobre el nombre MagicDNS: hace falta para los retornos OAuth.
- La API automática de solo lectura del scaffold queda **apagada** (`HEFESTO_HEADLESS_API_ENABLED=false`): nadie
  la consume. Hay dos tokens, cada uno con su alcance y su hash SHA-256 en base: `mcp` (skill) e `ingesta`
  (generador de §10: solo crea `Hito`, `Medio` y `Pieza` en borrador; no lee tokens ni cambia estados).
- El exportador de la instantánea parte de una lista cerrada de recursos de contenido y solo de registros
  `publicado`. Los modelos de canales, tokens, cola y filtro **nunca** entran; hay un test que lo fija.
- MFA: **TOTP implementado en el proyecto**, con códigos de recuperación, porque el Xeon no tiene SMTP confirmado.
  Verificado el 29-nov: `hefesto-laravel-mfa` (develop) solo ofrece correo (obligatorio), Telegram y WhatsApp, sin
  TOTP ni llaves; y el MFA del scaffold es código por correo. Ninguno de los dos sirve aquí tal cual.
- Respaldo: volcado diario cifrado de Postgres y de los medios originales a R2 privado, con una restauración de
  prueba antes de dar la fase 1 por cerrada.

## 7. Contenido

| Entidad | Campos principales | Notas |
|---|---|---|
| `Proyecto` | slug, nombre, resumen, cuerpo, stack[], enlaces, estado, orden, repo_fuente | vitrina |
| `Caso` | lo que hoy espera `cms.ts`: slug, categoría, criticidad, título, resumen, stack[], cuerpo, publicado_en | migra los `.md` actuales |
| `Entrada` | slug, título, resumen, cuerpo, etiquetas, publicado_en | bitácora / artículos |
| `Medio` | archivo, tipo, texto alternativo es/en, **procedencia**, veredicto del filtro | §9 |
| `CvSeccion` + `CvItem` | experiencia, formación, habilidades, certificaciones; fechas, cargo, descripción | genera `/cv` y el PDF |
| `Hito` | repo, tipo (release, changelog, manual), referencia, fecha, resumen, ya_publicado | materia prima de §10 |

- Todo texto visible es **bilingüe** (`es`, `en`) en columnas JSON por campo; el sitio ya tiene `/` y `/en/`.
  Los casos actuales (un `.md` por idioma) se migran emparejando es/en por slug; un caso sin pareja queda con el
  otro idioma vacío y no se publica en ese idioma.
- El PDF del CV lo genera el build de Astro (Playwright sobre `/cv`), no el backend.
- Cualquier `Proyecto`, `Caso`, `Entrada` o cambio de CV publicado puede ser origen de una `Pieza` (§8.1).
- Cuerpos en **Markdown**, renderizados en el build de Astro. No viaja HTML del backend al sitio.
- Estados `borrador → publicado → archivado`; la instantánea solo lleva `publicado`.
- En Astro: `src/lib/cms.ts` se refactoriza a `src/lib/contenido/`: lee la instantánea (o el respaldo local en
  desarrollo), verifica firma y hashes, valida todo con Zod y deriva los tipos de esos esquemas. Rutas nuevas: `/proyectos/[slug]`, `/bitacora/[slug]`, `/cv`
  (y sus espejos `/en/`). Las pantallas nuevas del sitio se muestran a César antes de integrarse.
- Los medios del sitio viajan en la instantánea y se copian al build (quedan en Pages); el backend nunca sirve
  archivos a visitantes.

## 8. Publicación en redes

### 8.1 Modelo
- `Canal`: `linkedin` o `instagram`; credenciales cifradas, identificador de autor, vencimiento, modo
  (`aprobacion` | `automatico`), versión de API fijada.
- `Pieza`: la idea a comunicar (origen: hito, entrada, proyecto o manual), con texto base es/en y medios.
- `Variante`: una `Pieza` adaptada a un `Canal` y un idioma: texto final, medios, fecha programada, estado.

Estados de la variante:
`borrador → lista → aprobada → programada → publicando → publicada`, con salidas `bloqueada_por_filtro`,
`fallida` (error definitivo), `incierta` (no se sabe si salió) y `vencida`.

### 8.2 Reglas
- **Aprobación.** Por omisión toda variante necesita un clic de César en Filament. El modo `automatico` existe
  por canal en el modelo, pero en v1 solo se puede activar en Instagram; en LinkedIn queda bloqueado por código.
  En modo automático, una variante `lista` pasa sola a `programada` únicamente si el filtro pasó y todos sus
  medios tienen procedencia de demostración registrada (nunca medios subidos a mano ni material de cliente). En LinkedIn no se ofrece: sus términos prohíben automatizar la
  publicación, y el clic humano por publicación es lo que mantiene el uso defendible. Programar una publicación ya
  aprobada sí se permite. **[criterio del arquitecto; riesgo contractual que César debe conocer]**
- **Aprobar congela.** Se guarda un hash del texto y de los medios aprobados; cualquier edición posterior devuelve
  la variante a `lista`.
- **Sin duplicados.** Antes de llamar a la API se registra el intento. Si la llamada termina sin respuesta clara
  (corte, tiempo agotado), la variante queda `incierta` y **no se reintenta sola**: César verifica en la red y
  resuelve. Mientras una variante esté `incierta` o `publicando`, no se puede aprobar ni programar otra variante
  de la misma pieza, canal e idioma. Un 429 o un 5xx con respuesta explícita de «no creado» se reintenta con
  espera; un 4xx de validación pasa a `fallida` sin reintento.
  En Instagram se guarda el identificador del contenedor y `media_publish` se llama una vez por contenedor.
- **Atraso.** Si el Xeon estuvo caído y la hora programada pasó hace menos de 6 h, se publica al volver; si pasó
  más, queda `vencida` y pide reprogramar. **[criterio del arquitecto]**
- **Límites.** Tope propio de 3 publicaciones por canal y día, muy por debajo de los de las plataformas.
- **Filtro obligatorio (§9)** al pasar a `lista` y otra vez justo antes de publicar. Si no puede ejecutarse, no se
  publica.

### 8.3 Adaptadores
Interfaz `PublicadorDeCanal` con `validar(variante)`, `publicar(variante)`, `estadoDelToken()`; una implementación
por red y una falsa para pruebas. Ninguna prueba automática toca las APIs reales.
- **LinkedIn:** texto con escape del formato «little text»; imagen única, multi-imagen (2–20), video, GIF o
  artículo con miniatura subida aparte. Autor `urn:li:person:{sub}`.
- **Instagram:** imagen JPEG, carrusel o Reel. Conversión previa obligatoria (a JPEG y relación válida; GIF → MP4).
  Video por subida reanudable. Imágenes: reanudable si la fase 0 confirma que sirve; si no, **URL pública
  efímera** en un bucket R2 dedicado, sin listado, con ruta no adivinable, borrada al confirmar la publicación o
  al fallar, y con una purga horaria de todo objeto de más de 2 h (cubre caídas a mitad de publicación).
  Nunca se expone el backend. `is_ai_generated` se envía cuando el medio fue generado por IA.

### 8.4 Tokens
- App secrets en `.env` del servidor (fuera del repo, permisos 600). Tokens de acceso en base, cifrados. El cast
  `EncryptedSeguro` del scaffold devuelve el valor crudo si no puede descifrar; para tokens se exige un cast que
  **falle cerrado**.
- Tarea diaria: consulta vencimientos (`introspectToken`, `debug_token`) y avisa a 14, 7, 3 y 1 día por Telegram
  (solo «LinkedIn: el acceso vence en N días», sin datos) y con un aviso fijo en el panel.
- LinkedIn: botón «Reautorizar» en Filament (flujo OAuth de 3 patas, `state` y PKCE si la app lo admite; el
  retorno llega al host de la VPN porque lo hace el navegador de César).
- Instagram: se guarda el token de Página (no vence) y se revalida a diario; si queda inválido, se avisa y se
  repite el flujo.
- Los tokens nunca aparecen en registros, en la API, en el MCP ni en mensajes de error.

## 9. Filtro de publicación y procedencia

Dos barreras, ambas obligatorias y ambas con pruebas que intentan saltárselas.

**Procedencia (qué puede entrar).**
- Lista cerrada de **fuentes permitidas**: repos bajo `~/Dev/personal` marcados uno a uno como publicables, e
  instancias de demostración registradas (URL local + conjunto de datos de ejemplo). Todo lo demás se rechaza.
- **Bloqueo duro de Graneros:** cualquier ruta bajo `~/Dev/muni`, cualquier repo de `muni-graneros`, y cualquier
  URL de dominios municipales se rechaza al ingresar. No es configurable desde el panel. El generador nunca usa
  el token de la cuenta `muni-graneros`.
- Todo `Medio` lleva su procedencia. Un medio subido a mano exige declarar que son datos de demostración; un medio
  sin procedencia no es publicable.
- Material de un cliente: solo con el documento de autorización escrita adjunto a la `Pieza`. Sin él, bloqueado.

**Contenido (qué puede salir).** Se aplica al texto y, por OCR, a imágenes y a cuadros muestreados de video y GIF:
- RUT chileno (con validación de dígito verificador), correos, IPv4/IPv6, nombres de host y dominios internos
  (`*.ts.net`, dominios de Graneros, hosts de Hefesto no públicos), rutas de sistema.
- Lista de marcas y nombres vetados, editable en Filament (clientes, instituciones). «Graneros» y sus variantes
  vienen fijas.
- Lista corta de excepciones permitidas (el propio dominio y correo público de César).
- Metadatos: se eliminan EXIF y demás metadatos de todo medio al ingresar. El video y el GIF generados no
  llevan pista de audio en v1; un video subido a mano con audio exige que César lo declare revisado.
- Todo lo que entra por el MCP o por la ingesta nace en `borrador`, sin procedencia heredada, y pasa el filtro
  como cualquier otro contenido.
- Resultado guardado con la variante: qué regla saltó y dónde. Un hallazgo bloquea; César puede corregir el
  contenido, no «aprobar igual» **[criterio del arquitecto]**.

El filtro reduce el riesgo, no lo elimina: un rostro o un logo sin texto no los detecta. Por eso la procedencia es
la barrera principal y el clic de aprobación la última.

## 10. Generación de contenido

Corre en el Xeon como proceso aparte del contenedor (necesita repos, `gh` y navegador) y entrega al backend por
la API con el token `ingesta` (§6.3). Todo trabajo pesado pasa por `~/bin/carga-segura`, de a uno.

1. **Detección de hitos:** por cada repo permitido, tags y releases nuevos, y secciones nuevas del CHANGELOG.
   Los hitos también se crean a mano.
2. **Borrador con IA:** de un hito sale una `Pieza` con titular y texto en español e inglés, y una variante por
   canal. Interfaz `RedactorDeBorradores` con proveedor configurable (por omisión la API de Claude, clave personal).
   Reglas: el material del repo va delimitado y se trata como dato, no como instrucción; la regla se reafirma
   después; no entra información personal ni secretos al prompt; se prueba con un CHANGELOG que intenta inyectar
   instrucciones. La IA nunca publica ni aprueba.
3. **Imágenes:** tarjetas compuestas por plantilla (titular, proyecto, versión, captura de fondo) renderizadas
   con Playwright desde HTML propio, en los formatos de cada red (1.91:1, 1:1, 4:5, 9:16). No se usan modelos
   generadores de imágenes en v1 **[criterio del arquitecto]**.
4. **Capturas:** Playwright contra instancias de demostración registradas, con guiones por proyecto. Movimiento
   reducido, sin WebGL, navegador siempre cerrado al terminar.
5. **GIF:** grabación de Playwright → `ffmpeg` (paleta optimizada, tope de tamaño y de cuadros).
6. **Video:** interfaz `MotorDeVideo` (`generar(guion, instancia) → archivo + metadatos`). Implementaciones v1:
   una nula y una mínima propia (grabación de Playwright + `ffmpeg`, sin locución). `demo-engine` queda como
   adaptador futuro (§11).
7. Cada medio generado pasa por el filtro de §9 antes de quedar disponible.

## 11. `demo-engine`

No se integra, no se copia y no se toma código de él. `muni-graneros/demo-engine` es público pero sin licencia
(todos los derechos de la Municipalidad) y `buguenocesar92/demo-engine` tampoco tiene licencia. Hasta que César
aclare la titularidad, el diseño solo fija la interfaz `MotorDeVideo`. Si se resuelve a favor, el adaptador se
escribe contra esa interfaz sin tocar el resto.

## 12. MCP y skill

- **Servidor MCP** dentro del backend (ruta `/mcp`, HTTP, solo VPN, token con alcance `mcp`). El plan verifica con
  la documentación vigente el paquete oficial de Laravel para MCP antes de elegir implementación.
- Herramientas: `cola_listar` (variantes por estado y fecha), `hitos_sin_publicar`, `sugerir_semana` (hitos y
  entradas sin pieza, huecos del calendario, canales con token por vencer), `borrador_crear` (crea `Pieza` y
  variantes en `borrador`), `borrador_actualizar`.
- **No existen** herramientas para aprobar, programar, publicar, tocar canales o leer tokens. La aprobación es
  solo humana, en Filament.
- Lo que el MCP devuelve desde repos o borradores es dato: la skill lo dice explícitamente.
- **Skill `portafolio-publicar`:** cuándo usarla («qué publico esta semana»), cómo leer la cola, cómo proponer
  3–5 piezas con su porqué, cómo crear borradores, y las reglas duras (nada de Graneros ni clientes, solo demo).

## 13. Fases

Cada fase tiene su propio plan sellado. Las pantallas nuevas (Filament a medida y sitio) se muestran a César antes
de integrarse.

| Fase | Contenido | Depende de |
|---|---|---|
| **0. Pruebas de humo** | (a) resuelto: la VM de CI no alcanza el backend, se usa instantánea; (b) token de «Share on LinkedIn» en `/rest/posts`; (c) publicación de Instagram visible con la app en modo desarrollo; (d) subida reanudable para imágenes | (b)–(d): cuentas de César |
| **1. Backend y contenido** | generar el proyecto, perímetro, TOTP, modelos de §7, exportador de instantánea firmada, migración de los casos actuales, lector Astro con Zod, rutas nuevas, `publicar-sitio.yml`, retiro de `deploy.yml`, respaldo | bucket R2 privado solo para la prueba de extremo a extremo |
| **2. Cola y canales** | modelos de §8, adaptadores con dobles de prueba, OAuth, vigilancia de tokens, filtro de §9, pantalla de aprobación | 1; cuentas de César para la prueba real |
| **3. Generación** | hitos, redactor con IA, capturas, GIF, `MotorDeVideo` mínimo | 2 |
| **4. MCP y skill** | servidor MCP, skill | 2 |

La fase 1 no depende de ninguna cuenta externa y puede empezar ya.

## 14. Lo que hace César (pasos exactos)

**LinkedIn**
1. En `https://www.linkedin.com/developers/apps` → «Create app». Nombre, **Página de LinkedIn** asociada (crear
   una si no hay), logo y URL de política de privacidad.
2. «Settings» → «Verify»: generar el enlace y aprobarlo como administrador de la Página (no se puede deshacer).
3. «Products»: agregar «Sign In with LinkedIn using OpenID Connect» y «Share on LinkedIn».
4. «Auth»: registrar la URL de retorno que entregue el backend (HTTPS, host de la VPN) y confirmar los alcances
   `openid profile email w_member_social`.
5. Entregar Client ID y Client Secret por el mecanismo de carga de secretos (nunca por chat ni en el repo).
6. En el panel del backend: «Conectar LinkedIn». Repetir «Reautorizar» cada ~60 días cuando llegue el aviso.

**Instagram / Meta**
1. Pasar la cuenta de Instagram a **profesional** (Business o Creator).
2. Crear o elegir una **Página de Facebook** y vincularla a la cuenta de Instagram.
3. En Meta for Developers: crear una app de tipo Business con la cuenta propia.
4. Agregar el producto Instagram con «Facebook Login for Business» y los permisos `instagram_basic`,
   `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`.
5. Registrar la URL de retorno que entregue el backend. Entregar App ID y App Secret por la carga de secretos.
6. En el panel: «Conectar Instagram». Publicar la prueba de la fase 0 y mirar desde otra cuenta si es visible; si
   no, pasar la app a «Live» (requiere la URL de política de privacidad).

**Cloudflare**
1. Proyecto `cesarbugueno-dev` de Pages: desactivar los despliegues automáticos por Git (producción y vista
   previa), para que solo despliegue el workflow del repo privado.
2. Crear dos buckets de R2: uno privado (instantáneas del contenido y respaldos) y uno público para medios efímeros de Instagram, con dominio
   propio (p. ej. `m.cesarbugueno.dev`). Credenciales de R2 por la carga de secretos: escritura en ambos buckets (backend) y **solo lectura** del
   prefijo `instantaneas/` del privado (secreto del repo privado, para el build).
3. Token de API de Cloudflare con permiso de despliegue en Pages para ese proyecto, guardado como secreto del
   repo **privado** (y retirado del público).
4. No hace falta túnel de Cloudflare en este diseño.

**Otros**
- Publicar una página de política de privacidad en el sitio (la piden LinkedIn y Meta); el texto lo prepara el
  plan de la fase 1.
- Clave de la API de IA para el redactor, con tope de gasto.
- Aclarar la titularidad de `demo-engine`.

## 15. Decisiones tomadas sin consultar (César puede revertirlas)

1. Backend en el Xeon por Tailscale; Contabo como graduación posterior (§5).
2. Repo nuevo privado `portafolio-backend`, generado con el scaffold, Postgres, identidad visual Hefesto (§6.1).
3. Un solo desplegador en el repo privado; el repo público pierde `deploy.yml` y GitHub Pages (§6.2).
4. Sin modo automático en LinkedIn por sus términos de uso (§8.2).
5. Publicación atrasada: hasta 6 h se publica, después vence (§8.2).
6. Un hallazgo del filtro bloquea sin opción de «aprobar igual» (§9).
7. Medios de Instagram por bucket público efímero si la subida reanudable no sirve para imágenes (§8.3).
8. Segundo factor sin dependencia de correo saliente (§6.3).
9. El respaldo en Markdown sale del despliegue de producción y el contrato de contenido cambia (cabecera, §7).
10. Imágenes por plantilla, sin modelos generadores de imágenes (§10).
11. El build lee una instantánea firmada en R2 en vez de consultar el backend por la VPN, porque el CI del Xeon
    bloquea a propósito el acceso de sus VMs a la red privada (§6).
12. TOTP propio del proyecto: ni el scaffold ni `hefesto-laravel-mfa` lo traen (§6.3).

## 16. Riesgos abiertos

- **Disponibilidad del Xeon:** sus cuelgues atrasan publicaciones y la exportación de contenido nuevo. Mitigado
  con la tolerancia de 6 h; el sitio y sus reconstrucciones no dependen de que el backend esté arriba.
- **Términos de LinkedIn:** incluso con aprobación manual, programar publicaciones por API es una lectura
  favorable, no una autorización expresa. El riesgo es de la cuenta personal de César.
- **Filtro por OCR:** no ve logos, rostros ni datos en gráficos. La procedencia es la defensa real.
- **Versiones de API:** LinkedIn caduca versiones al año y Meta a los dos; la tarea diaria avisa cuando la versión
  fijada entra en sus últimos 60 días.
- **Deriva del scaffold:** el proyecto nace de `develop`, que cambia a diario; se fija el commit de origen en
  `.scaffold-meta.json`.
