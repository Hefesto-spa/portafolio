# ROL Y OBJETIVO
Actúa como Principal Frontend Architect, Staff UI/UX Engineer y DevSecOps Specialist. **Evoluciona** el repo existente `buguenocesar92/portafolio` (`https://cesarbugueno.dev`). No lo reescribas desde cero. Añade una isla 3D y un caso de estudio central: **Calify & Fit**, una PWA de salud y bienestar construida sobre el ecosistema Hefesto Scaffold.

# 0. ESTADO ACTUAL DEL REPO (respétalo)
- **Stack ya instalado:**
  - Astro **7.x** (usa la última estable. No hagas downgrade a Astro 5, la API que necesitamos es la misma).
  - React 19, TypeScript estricto y Tailwind **v4** (`@tailwindcss/vite`, tema en `src/styles/global.css`).
  - shadcn/ui (Radix, preset Nova) en `src/components/ui/`.
  - `@astrojs/sitemap`, `@fontsource-variable/inter` y `@fontsource-variable/jetbrains-mono`.
- **Ya existe:**
  - `BaseLayout.astro` y `SEO.astro`, con OG, Twitter, canonical, hreflang y JSON-LD.
  - `StatusBar.astro` y `Landing.astro`, compartido por `/` (ES) y `/en/` (EN).
  - `InfrastructureBlueprint.tsx`, la isla 2D accesible con pestañas.
  - `CaseCard.astro`, `src/lib/cms.ts` (API Filament con Bearer y fallback a `src/content/cases/*.md`) y `src/i18n/ui.ts` con todos los textos EN/ES.
  - `src/data/site.ts` con URLs.
- **Despliegue:** GitHub Pages, workflow `.github/workflows/deploy.yml` con Node 24 y `withastro/action@v6`. DNS en Cloudflare con **nube gris** (DNS only). Todo es **SSG estático**: sin SSR ni endpoints.
- **Pendientes que debes respetar o dejar marcados con `TODO`:**
  - URL real de LinkedIn.
  - PDFs de CV en `public/cv/`.
  - Imagen OG en PNG de 1200×630.
- **Regla de i18n:** todo texto nuevo va en `ui.ts` (ES y EN). No pongas strings sueltos en los componentes.

# 1. ESTÉTICA Y DISEÑO
- **Paleta:**
  - Fondo `#090A0F` (`obsidian`).
  - Superficies `#11131C` con `border-slate-800/80`.
  - Acento primario `#10B981` (`emerald-term`) para seguridad y estados activos.
  - Acento secundario `#F59E0B` (`amber-forge`) para la forja Hefesto y las alertas.
  - Reutiliza los tokens existentes.
- **Tipografía:** Inter para lectura. JetBrains Mono es obligatoria para métricas, comandos CLI, hashes de bloques, tags y datos técnicos.
- **Cero clichés:** prohibidas las barras de porcentaje de habilidades. Todo se demuestra con diagramas interactivos, métricas verificables y casos reales.

# 2. LANDING (`src/pages/index.astro` y `src/pages/en/index.astro`)
Modifica `Landing.astro` y `ui.ts`. No dupliques páginas.

1. **Top Status Bar.**
   - Cambia el texto a: `SYSTEM STATUS: OPERATIONAL | CI/CD: DUAL-XEON RUNNER ONLINE | SECURE TUNNEL: CLOUDFLARE + TAILSCALE`.
   - Indicador verde pulsante.
   - Links a GitHub (`buguenocesar92`), LinkedIn y CV EN/ES.
   - Es un elemento visual estático. No simules telemetría en vivo ni la presentes como real.
2. **Hero.**
   - Badge mono: `./scaffold new "Platform_Engineering" --shared=hefesto --security=strict`.
   - H1: "Senior Platform Engineer, Full-Stack Architect & DevSecOps Specialist."
   - Subtítulo ES: "Diseño factorías de software deterministas, infraestructuras aisladas en islas Docker Rootless y sistemas de salud y bienestar ultraseguros. Transformo arquitecturas frágiles en ecosistemas auditables, de alto rendimiento y privados por diseño."
   - Dame también la versión EN.
   - CTAs: `[Explorar Arquitectura Hefesto]` ancla a `#hefesto`, y `[Ver Caso de Estudio: Calify & Fit]` enlaza a `/cases/calify-fit/`.
3. **Isla 3D `InfrastructureBlueprint3D.tsx`** (Three.js con `@react-three/fiber` y `drei`, o Three puro, más GSAP).
   - Escena con tres zonas:
     - Nodo Dual-Xeon local.
     - Islas Docker rootless en VPS (Contabo).
     - Enlaces cifrados, con Tailscale (malla) y Cloudflare Tunnel (borde) como flujos de partículas.
   - Al seleccionar un nodo, un panel lateral muestra su detalle en mono.
   - **Reglas obligatorias de rendimiento y accesibilidad:**
     - Carga con `client:visible` e `import()` dinámico. Three.js **no** puede entrar en el bundle inicial.
     - Presupuesto: JS inicial de la landing por debajo de 100 KB gzip. El chunk 3D se carga solo al hacerse visible.
     - **Fallback sin WebGL, con `prefers-reduced-motion`, o en móviles de gama baja:** renderiza el `InfrastructureBlueprint.tsx` 2D existente. No lo borres.
     - Pausa el `requestAnimationFrame` cuando la pestaña está oculta o el canvas está fuera de pantalla. Limita `devicePixelRatio` a 2.
     - Navegación por teclado y roles ARIA equivalentes a la versión 2D. El canvas lleva `aria-hidden` y el contenido textual vive en el DOM.
     - Libera geometrías, materiales y GSAP timelines en el cleanup del efecto.
   - **Seguridad de la información:** no muestres IPs, hostnames, puertos ni rutas reales de producción. Usa etiquetas genéricas (`island-01`, `edge`, `mesh`).
4. **Bento Grid técnico** (4 tarjetas, la primera destacada a 2 columnas):
   - **Estrella:** "Calify & Fit — PWA de salud personal, onboarding clínico, botón de pánico y audioterapia Zen, integrada con Hefesto Scaffold". Resumen de arquitectura: Astro + React, backend Laravel 13 con FrankenPHP, tipos TypeScript sincronizados con el backend, almacenamiento cifrado y pauta nutricional automatizada. CTA al caso.
   - Hefesto Scaffold (`bin/scaffold`).
   - Suite de Cumplimiento Legal & Criptografía (Ley 21.719 / ARCOP).
   - SecOps & Threat Intelligence Daemons.
   - Reutiliza el contenido ya definido en `showcase` de `ui.ts` y agrega la tarjeta estrella.
5. **Casos y post-mortems:** mantén la sección alimentada por `cms.ts`. Calify & Fit debe aparecer como caso destacado.

# 3. CASO DE ESTUDIO `src/pages/cases/calify-fit.astro`
Es una **página dedicada, estática y bilingüe**. Si hay conflicto con `[slug].astro`, define la ruta estática específica antes que la dinámica y excluye `calify-fit` del `getStaticPaths` dinámico.

- **Contexto.** Describe el problema de producto y de ingeniería: una persona en recuperación médica necesita una herramienta diaria que sea simple, segura y privada.
- **Arquitectura de seguridad.** Diagrama interactivo (SVG o React) de:
  - PWA estática;
  - túnel VPN Tailscale;
  - backend oculto (no expuesto a Internet);
  - cifrado en reposo y en tránsito.
- **Modos de operación.** Cada uno es una mini-demo interactiva con **datos ficticios**:
  1. Onboarding clínico.
  2. Motor de déficit calórico, con calculadora funcional en el cliente.
  3. Galería de evolución fotográfica con slider antes/después, con imágenes de ejemplo o ilustraciones. **Nunca fotos reales**.
  4. Espejo emocional / journaling.
  5. Botón de pánico, con flujo de respuesta de ejemplo.
  6. Reproductor de mantras Zen, con audio libre de derechos o generado. Debe respetar autoplay (inicia solo por acción del usuario), tener controles accesibles y no cargar el audio hasta que se pulsa play.
- **Métricas de calidad.** Solo cifras que yo pueda respaldar (PHPStan nivel 8, Pest, Playwright E2E, WCAG 2.2 AA, Lighthouse). Si no tienes el dato, deja `TODO: métrica`. **No inventes números.**
- **Stack y decisiones** (tags en mono). Incluye una sección "Trade-offs y decisiones" al estilo ADR.

# 4. PRIVACIDAD Y CONSIDERACIONES ÉTICAS (críticas)
- **Datos médicos personales.** El caso toca una condición médica propia (fractura craneal, restricciones dietarias y similares).
  - Redáctalo en **tono clínico-técnico y a nivel de requisitos de producto**. Evita detalles íntimos que no aporten al caso.
  - Deja una constante `SHOW_PERSONAL_MEDICAL_CONTEXT` en `src/data/site.ts`, en `false` por defecto, para que yo decida cuánto publicar.
  - Redacta el texto de contexto en dos variantes: genérica (por defecto) y personal.
- **Claims de seguridad.** No afirmes "100% privado" ni "ultraseguro" si no hay evidencia. Usa lenguaje verificable, como "privado por diseño: sin analítica de terceros, datos cifrados, backend no expuesto". Cada claim técnico debe poder respaldarse con una prueba o un enlace.
- **Sin telemetría de terceros** en el sitio. Sin cookies. Si agregas analítica, que sea sin cookies y se justifique.

# 5. CALIDAD, SEO Y ACCESIBILIDAD
- TypeScript `strict` sin `any` nuevos. `astro check` limpio.
- WCAG 2.2 AA: contraste, foco visible, orden de tabulación, landmarks y `prefers-reduced-motion`.
- SEO: `SEO.astro` para la página del caso (`type="article"`, JSON-LD `TechArticle`), hreflang ES/EN y entradas en el sitemap.
- Lighthouse objetivo móvil: Performance ≥ 90, Accessibility 100, SEO 100. Reporta los valores reales medidos. No los estimes.
- Seguridad de contenido: no uses `set:html` con contenido sin sanitizar. Si el CMS devuelve HTML, indica cómo se sanitiza.
- Compatible con GitHub Pages: rutas con `trailingSlash`, sin features de servidor, assets con hash.

# 6. ENTREGABLES
1. Lista de **archivos nuevos y modificados** con su ruta.
2. Dependencias nuevas (justifica cada una y su peso).
3. Código completo de:
   - `InfrastructureBlueprint3D.tsx` (con su fallback),
   - `calify-fit.astro`,
   - las mini-demos React,
   - los cambios en `Landing.astro` y `ui.ts` (EN/ES).
4. Verificación: ejecuta `astro build` con Node ≥ 22.23.4 y confirma que pasa. Indica el tamaño de los bundles.
5. Lista de `TODO` que dependen de mí (métricas, textos médicos, audio, LinkedIn, CV, OG).
6. Commits pequeños y descriptivos. Confirma que el workflow de Pages sigue pasando antes de dar el trabajo por terminado.
