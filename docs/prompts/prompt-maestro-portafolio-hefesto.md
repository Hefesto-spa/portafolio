# PROMPT MAESTRO PARA CHATGPT — Portafolio "Wow" + Integración Hefesto + Opción `--frontend=astro`

> Copia desde la siguiente línea. Antes de enviarlo, adjunta o pega: (a) el árbol de `src/` del portafolio, (b) `src/lib/cms.ts` y `src/i18n/ui.ts`, (c) `presets/esquema.json` de Hefesto Scaffold.

---

## ROL
Actúa como un **equipo de tres personas**:
1. **Principal Frontend Architect** (Astro, React, rendimiento, accesibilidad).
2. **Creative Technologist** (GSAP, Three.js, shaders, motion design).
3. **Staff Platform Engineer / DevSecOps** (Laravel, Docker rootless, túneles, contratos de API).

Habla en español técnico. Entrega código completo y ejecutable, no pseudocódigo. Cuando falte información, **pregunta o deja un `TODO` explícito. No inventes** métricas, URLs, IPs, endpoints ni resultados de pruebas.

## OBJETIVO (tres entregables)
- **A.** Evolucionar el portafolio `https://cesarbugueno.dev` a un diseño memorable, con GSAP, Three.js y componentes animados, sin sacrificar rendimiento, accesibilidad ni seguridad.
- **B.** Dejar el **esqueleto de integración futura con la API de Hefesto** (Laravel 13 + Filament 5), con contrato tipado, cliente, fallback y mocks, de modo que conectarla después sea cambiar una variable de entorno.
- **C.** Diseñar la **tercera opción de frontend de Hefesto Scaffold**, `--frontend=astro`, para sitios que necesitan SEO (como este portafolio), junto a las dos que ya existen (`livewire` e `inertia-react`).

---

## 1. CONTEXTO REAL (no lo contradigas)

### 1.1 Portafolio (repo `buguenocesar92/portafolio`)
- **Stack actual:**
  - Astro **7.x** en SSG estático.
  - React 19 y TypeScript estricto.
  - Tailwind **v4** (`@tailwindcss/vite`, tema en `src/styles/global.css`).
  - shadcn/ui (Radix, preset Nova).
  - `@astrojs/sitemap`, `@fontsource-variable/inter` y `@fontsource-variable/jetbrains-mono`.
- **Existente:**
  - `BaseLayout.astro` y `SEO.astro` (OG, Twitter, canonical, hreflang y JSON-LD).
  - `StatusBar.astro`, `Landing.astro` (compartido por `/` en ES y `/en/` en EN) y `CaseCard.astro`.
  - `InfrastructureBlueprint.tsx` (isla 2D accesible con pestañas).
  - `src/lib/cms.ts` (API Filament con Bearer y **fallback a Markdown local** en `src/content/cases/*.md`).
  - `src/i18n/ui.ts` con todos los textos EN/ES, y `src/data/site.ts`.
- **Despliegue:** GitHub Pages por GitHub Actions (Node 24, `withastro/action@v6`). El DNS está en Cloudflare con la nube gris (DNS only). No hay SSR ni endpoints en producción.
- **Reglas del repo:**
  - Todo texto nuevo va en `ui.ts` (ES y EN).
  - Respeta la paleta y tipografías de la sección 2.
  - Pendientes que no puedes resolver tú: URL de LinkedIn, PDFs de CV e imagen OG PNG. Déjalos como `TODO`.

### 1.2 Hefesto Scaffold (`bin/scaffold`)
Generador PHP de sistemas Hefesto: Laravel 13 + Filament 5 + Livewire 4 sobre FrankenPHP/Octane, MariaDB 11 o PostgreSQL 17, Pest 4, PHPStan nivel 8 y Playwright.
- **Modos:** `./scaffold new` (asistente), `./scaffold new "Mi Sistema" --shared=hefesto` (flags) y `./scaffold new --desde=scaffold.json` (manifiesto validado por `presets/esquema.json`). Hay `--dry-run`.
- **Flags relevantes:** `--shared=hefesto` (obligatorio), `--frontend=livewire|inertia-react`, `--db=mariadb|postgres`, `--preset`, `--con=a,b`, `--port`, `--no-up/--no-git/--no-assets`, `--repos-locales`.
- **Fuente de verdad:** `scaffold.json` + `.scaffold-meta.json` en la raíz del proyecto generado. Existen `scaffold info` y `scaffold add <opcional>`.
- **Capas actuales:**

  | Capa | Tecnología | Ruta |
  |---|---|---|
  | Landing pública (SEO) | Blade puro, sin JS ni sesión | `/`, `config/sitio.php` |
  | Consola de operador (opcional) | Inertia + React + TS (`--frontend=inertia-react`) | `/consola` |
  | Panel privado | Filament 5 + Livewire 4 (SPA) | `/admin` |

- **Seguridad de fábrica:** CSP con nonce por petición (spatie/laravel-csp), cabeceras de endurecimiento, MFA obligatoria en el panel, cifrado de campos sensibles (`EncryptedSeguro`), límites por IP, `TRUSTED_PROXIES` acotado y módulo ARCOP (Ley 21.719).
- **Paquetes privados:** `hefesto/laravel-shared`, `hefesto/laravel-ui` y `hefesto/laravel-candados` (dev).
- **Despliegue:** cada proyecto vive en una **isla Docker rootless** (usuario sin privilegios, su propio `dockerd`, un único puerto interno al borde, runner propio). Workflow `desplegar.yml`; las migraciones **nunca** se aplican solas (workflow manual `migrar.yml`). `./scaffold provision <slug>`.
- **Candados:** tests que fijan decisiones, entre ellos `MigracionesPortablesTest` (MariaDB y PostgreSQL), `EsquemaDiagramaTest`, PHPStan nivel 8 y Playwright WCAG 2.2 AA.

---

## 2. ESTÉTICA: "Industrial Cyber-Architecture / Dark Terminal"
- **Paleta:**
  - Fondo `#090A0F` (obsidian).
  - Superficies `#11131C` con `border-slate-800/80`.
  - Primario `#10B981` (emerald, seguridad y estados activos).
  - Secundario `#F59E0B` (amber, forja y alertas).
  - Reutiliza los tokens existentes.
- **Tipografía:** Inter para lectura. **JetBrains Mono obligatoria** para métricas, CLI, hashes, tags y datos técnicos.
- **Prohibido:** barras de porcentaje de habilidades y otros clichés. Todo se demuestra con diagramas interactivos, métricas verificables y casos reales.
- **Dirección de arte.** Propón y justifica un lenguaje visual coherente, con estos elementos:
  - Fondo de rejilla técnica con profundidad (ya hay una rejilla CSS).
  - Escena 3D de infraestructura como pieza central (ver 3.2).
  - Microinteracciones tipo terminal (cursor, typewriter, scramble de texto).
  - Tarjetas con borde luminoso que sigue al cursor (spotlight).
  - Transiciones de sección con scroll (ScrollTrigger).
  - Un detalle memorable: HUD con coordenadas, reloj en UTC y estado "build hash".

---

## 3. ENTREGABLE A — Evolución visual del portafolio

### 3.1 Sistema de animación (GSAP)
- Dependencias: `gsap` (core + `ScrollTrigger` + `SplitText`, ya gratuitos) y, si lo justificas, `lenis` para scroll suave. Indica el peso de cada una.
- Crea un módulo `src/lib/motion/` con:
  - registro único de plugins;
  - utilidades `reveal`, `splitReveal`, `scrambleText`, `magnetic` y `spotlight`;
  - un `useGsap` / `useReducedMotion` para las islas React, con **cleanup obligatorio** (`gsap.context().revert()`).
- Animaciones previstas:
  - Hero: typewriter del badge `./scaffold new …` y entrada escalonada del H1.
  - Secciones: reveal al hacer scroll.
  - Bento: spotlight y tilt sutil.
  - Contadores de métricas en mono (solo si el dato es real).
  - Barra de progreso de scroll.
- **Regla:** si `prefers-reduced-motion: reduce`, desactiva todo movimiento no esencial y muestra el estado final. Ningún contenido debe depender de una animación para ser legible.

### 3.2 Escena 3D (Three.js)
- Componente React `InfrastructureBlueprint3D.tsx` con Three.js (puro o `@react-three/fiber` + `drei`; justifica la elección por peso).
- Escena **abstracta y genérica**: nodo Dual-Xeon local; islas rootless en un VPS; enlaces cifrados como flujos de partículas (malla Tailscale y borde Cloudflare Tunnel). Interacción: hover/selección de nodo que abre un panel con su detalle, y cámara con parallax suave al mover el cursor.
- **Obligatorio:**
  - Cargar con `client:visible` e `import()` dinámico. Three.js no puede entrar al bundle inicial. Presupuesto de JS inicial de la landing: menos de 100 KB gzip.
  - **Fallback** al `InfrastructureBlueprint.tsx` 2D existente cuando no hay WebGL, hay `prefers-reduced-motion` o el dispositivo es de gama baja (heurística documentada).
  - Pausar el render cuando la pestaña está oculta o el canvas fuera de viewport (`IntersectionObserver` y `visibilitychange`). Limitar `devicePixelRatio` a 2.
  - Liberar geometrías, materiales, texturas y timelines en el cleanup.
  - Accesibilidad: el canvas lleva `aria-hidden`. El contenido textual equivalente vive en el DOM y es navegable por teclado.
  - **No mostrar IPs, hostnames, puertos ni rutas reales de producción**: solo etiquetas genéricas (`island-01`, `edge`, `mesh`).

### 3.3 Componentes llamativos (lista mínima)
Propón e implementa al menos: `SpotlightCard`, `TerminalTyper`, `ScrambleHeading`, `MagneticButton`, `ScrollProgress`, `MarqueeTags` (stack en mono), `GlitchStatusBadge` y un `ArchitectureDiagram` SVG animado (flujo CI/CD → isla → borde). Cada uno con props tipadas, accesible por teclado y sin dependencias innecesarias. Para los componentes de UI base reutiliza shadcn/ui.

### 3.4 Rendimiento y calidad (medibles)
- TypeScript `strict`, sin `any` nuevos. `astro check` limpio.
- WCAG 2.2 AA: contraste, foco visible, landmarks y orden de tabulación.
- Objetivo Lighthouse móvil: Performance ≥ 90, Accessibility 100, SEO 100. **Reporta valores reales medidos con `astro build` + Lighthouse. No los estimes.**
- Fuentes autohospedadas (ya con fontsource). Sin cookies ni analítica de terceros.
- Sin `set:html` con contenido sin sanitizar. Si el CMS devuelve HTML, indica cómo se sanitiza.

---

## 4. ENTREGABLE B — Esqueleto de integración con la API de Hefesto

Objetivo: el portafolio consume en build-time (SSG) contenido de un sistema Hefesto (Filament como CMS headless), con **degradación elegante** si la API no está disponible.

1. **Contrato de API (propuesta para que Hefesto lo implemente).** Define un documento OpenAPI 3.1 en `docs/contrato-api-hefesto.yaml` con, como mínimo:
   - `GET /api/v1/cases` y `GET /api/v1/cases/{slug}` (casos y post-mortems).
   - `GET /api/v1/projects` (vitrina).
   - `GET /api/v1/site-status` (estado público no sensible).
   - Campos: `slug`, `lang` (`es|en`), `title`, `summary`, `category`, `criticality` (`low|medium|high|critical`), `stack[]`, `body_html` o `body_md`, `reading_minutes`, `published_at`, `updated_at`.
   - Paginación, `ETag`/`If-None-Match`, errores en `application/problem+json` y versionado en la URL.
2. **Autenticación.** Bearer token de **solo lectura** con scope mínimo. Se pasa solo en build (`FILAMENT_API_URL`, `FILAMENT_API_TOKEN`, nunca con prefijo `PUBLIC_`) y se guarda como secret del repo. Propón la rotación.
3. **Cliente tipado en `src/lib/hefesto/`:**
   - tipos generados desde el OpenAPI (`openapi-typescript`);
   - validación en runtime con **Zod** de toda respuesta externa;
   - timeout, reintentos con backoff y caché de build;
   - fallback a `src/content/cases/*.md` (ya existe en `cms.ts`; refactorízalo, no lo dupliques).
4. **Modo mock.** `HEFESTO_MOCK=1` sirve fixtures locales con la misma forma que la API, para desarrollar sin red.
5. **Sanitización.** Si llega `body_html`, define una política de sanitización (lista blanca de etiquetas) antes de renderizar. Prefiere `body_md`.
6. **Pruebas.** Vitest para el cliente (casos: 200, 304, 401, timeout, JSON inválido) y un test de contrato contra el OpenAPI.
7. **Contraparte Laravel (documenta, no implementes sin que lo pida):** esboza el controlador, el `Resource`, la política de tokens (Sanctum con abilities de solo lectura), rate limit y CORS cerrado. Debe respetar los candados de Hefesto (PHPStan 8, Pest, CSP).

> Importante: GitHub Pages es **estático**. La API se consulta en el build, no desde el navegador del visitante. Si en el futuro quiero contenido que se actualice sin redeploy, propón un **webhook** desde Filament que dispare `repository_dispatch` para reconstruir el sitio.

---

## 5. ENTREGABLE C — `--frontend=astro` en Hefesto Scaffold

Hoy el scaffold ofrece `livewire` e `inertia-react`. Diseña una **tercera opción para sistemas públicos con SEO** (portafolios, landings, documentación), donde Laravel/Filament actúa como **backend headless** y la capa pública la sirve Astro.

### 5.1 Qué debe resolver
- `./scaffold new "Mi Sitio" --shared=hefesto --frontend=astro` genera un proyecto con **dos servicios**:
  - **`web`**: Astro (SSG por defecto, SSR opcional con adaptador Node).
  - **`api`**: Laravel 13 + Filament 5 (panel `/admin` y API `/api/v1`), con las mismas garantías de seguridad (MFA, CSP, ARCOP).
- El `scaffold.json` y `presets/esquema.json` incorporan `frontend: "astro"` (validación y mensajes de error en español, como el resto).
- `scaffold add` y `scaffold info` reconocen la opción.
- El generador sigue siendo **determinista**: `--dry-run` imprime el plan, y los candados (tests) fijan la decisión.

### 5.2 Modos de despliegue (compáralos y recomienda uno por caso)
1. **Público estático** (como este portafolio): Astro SSG en GitHub Pages o Cloudflare Pages. La API de Hefesto **no** es pública: el build la consulta por un canal privado (runner self-hosted dentro de la malla Tailscale, o token de solo lectura con allowlist). Rebuild por webhook.
2. **Isla Docker rootless con túnel:** Astro (SSR o servidor estático) y Laravel en la misma isla, **un único puerto interno al borde**, publicado con **Cloudflare Tunnel** (sin puertos abiertos). `/admin` restringido con Cloudflare Access.
3. **Privado por VPN:** todo accesible solo vía **Tailscale** (sin exposición pública); útil para paneles y apps internas.

Para cada modo indica: diagrama, superficie de ataque, qué cambia en `docker-compose.prod.yml`, en `desplegar.yml` y en `provision`, y cómo se rotan los secretos (SOPS).

### 5.3 Entregables de diseño
- Árbol de archivos que el generador añade (`web/`, plantillas Astro, Dockerfile del `web`, compose, workflow de build y deploy).
- Cambios en `bin/scaffold`, en el esquema JSON y en la capa de plantillas.
- Lista de **nuevos candados** (tests): p. ej. el `web` corre como usuario no root, no hay secretos en el bundle del cliente, CSP coherente entre `web` y `api`, y `MigracionesPortablesTest` sigue verde en ambos motores.
- Plan de migración y compatibilidad: los proyectos `livewire` e `inertia-react` existentes no se ven afectados.
- Riesgos y decisiones abiertas, en formato ADR.

---

## 6. SEGURIDAD Y PRIVACIDAD (transversal, no negociable)
- No expongas datos reales de infraestructura (IPs, hostnames, puertos, rutas, nombres de islas) en código, mocks, comentarios ni capturas.
- Claims de seguridad **verificables**. No escribas "100% seguro" ni "ultraseguro". Cada afirmación técnica debe poder respaldarse con una prueba, un test o un enlace.
- Secretos solo en variables de entorno / secrets del CI. Nunca en el repo, nunca con prefijo `PUBLIC_`.
- Sin cookies ni telemetría de terceros en el portafolio.
- Datos de ejemplo siempre ficticios. Si un caso toca información médica o personal, el contexto sensible va detrás de una constante de configuración (`SHOW_PERSONAL_MEDICAL_CONTEXT`, apagada por defecto).

---

## 7. FORMA DE RESPONDER
Trabaja en **fases** y **detente al final de cada una** para que yo valide:

1. **Fase 0 — Preguntas.** Haz las preguntas bloqueantes (máximo 8) y lista los supuestos que tomarás.
2. **Fase 1 — Diseño.** Dirección de arte, árbol de archivos nuevo/modificado, dependencias con su peso y diagramas (mermaid) de la arquitectura A, B y C.
3. **Fase 2 — Portafolio (A).** Código completo: módulo de motion, componentes, escena 3D con fallback y cambios en `Landing.astro` y `ui.ts`.
4. **Fase 3 — Integración (B).** OpenAPI, cliente tipado con Zod, mocks, tests y el refactor de `cms.ts`.
5. **Fase 4 — Scaffold (C).** Diseño detallado y parches propuestos para `bin/scaffold`, el esquema, las plantillas y los candados.
6. **Fase 5 — Verificación.** Comandos exactos para validar (`astro build` con Node ≥ 22.23.4, `astro check`, Vitest, Lighthouse, `scaffold new --dry-run`), tamaño de bundles y lista de `TODO` que dependen de mí.

**Formato:** archivos completos con su ruta como título, sin omitir partes ("…resto igual"). Commits pequeños y descriptivos. Indica siempre qué verificaste y qué no pudiste verificar.
