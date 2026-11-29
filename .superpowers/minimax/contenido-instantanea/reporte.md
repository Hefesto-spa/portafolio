# Reporte de construcción — contenido-instantanea

Plan: `.superpowers/minimax/contenido-instantanea/plan.md` (rama `feature/contenido-instantanea`).
Estado: **plan cumplido entero, sin bloqueo**. Todo commiteado en local; sin push, PR ni despliegue
(el plan los deja fuera de alcance).

## Qué quedó hecho

| Tarea | Archivos | Estado |
| :---- | :------- | :----- |
| 1 — Dependencias y esquema | `package.json`, `package-lock.json`, `vitest.config.ts`, `src/lib/contenido/esquema.ts`, `tests/contenido/esquema.test.ts` | 12 tests en verde |
| 2 — Firma y hashes | `src/lib/contenido/verificar.ts`, `tests/contenido/ayuda.ts`, `tests/contenido/verificar.test.ts` | 14 tests en verde |
| 3 — Markdown seguro | `src/lib/contenido/markdown.ts`, `tests/contenido/markdown.test.ts` | 11 tests en verde |
| 4 — Instantánea y casos | `src/lib/contenido/instantanea.ts`, `src/lib/contenido/casos.ts`, sus dos tests | 8 tests en verde |
| 5 — Integración | `src/lib/contenido/index.ts`, `src/components/CasePage.astro`, `src/pages/cases/[slug].astro`, `src/pages/en/cases/[slug].astro`, `src/components/CaseCard.astro`, `src/components/Landing.astro`, `src/env.d.ts`, `scripts/instantanea-demo.mjs`, `.env.example`, `.github/workflows/quality.yml`, `README.md`; **se elimina `src/lib/cms.ts`** | 9 verificaciones en el estado indicado |

Total: 45 tests (`npm test`) en verde. `red-team-fuzzer .` y `universal-pattern-detector --with-semgrep .`
sin hallazgos (0 alto, 0 medio, 0 bajo) en la corrida final.

## Verificaciones de la tarea 5 (las nueve del plan)

1. `npm test` → 0 · 2. `npm run build` (respaldo local) → 0 · 3. rutas actuales → 0 ·
4. `--rojo` `CONTENIDO_EXIGIR=1 npm run build` → falla (1) · 5. build con instantánea de demostración
→ 0 (`/cases/caso-demo/`, `/en/cases/caso-demo/`, `/cases/demo-english-only/` y el título en español) ·
6. `--rojo` instantánea alterada → falla (1), sin caer al respaldo · 7. `! grep -rn "FILAMENT_API\|lib/cms" …` → 0 ·
8. `node scripts/check-dossier.mjs` → 0 · 9. escáneres finales → 0.

El HTML de los casos existentes no cambia: se compiló el commit previo a la tarea 5 en un directorio
temporal y el `diff` del HTML generado sale idéntico salvo el **nombre** del bundle CSS
(`cms.83LoAY5m.css` → `contenido.83LoAY5m.css`, mismo contenido y mismo hash), que Astro deriva del
módulo del que cuelgan los estilos globales de la página.

## Decisiones y desvíos que el arquitecto debe conocer

1. **`resumen` puede estar nulo en los dos idiomas.** El contrato dice que todo campo bilingüe exige
   "al menos uno no nulo", pero el test del plan (`tests/contenido/casos.test.ts`) parsea un contenido
   válido con `resumen: { es: null, en: null }`. Se resolvió a favor del test: la regla de "al menos un
   idioma" se aplica a `titulo` y `cuerpo` (los que deciden si el caso existe en ese idioma) y
   `resumen` admite ambos nulos (se traduce a cadena vacía). Si el contrato debe ser estricto también
   para `resumen`, hay que cambiar el test del plan.
2. **`src/env.d.ts` no estaba en la lista de archivos de la tarea 5**, pero la verificación 7 exige que
   no queden referencias a `FILAMENT_API`. Se reemplazó el bloque `ImportMetaEnv` por un comentario que
   deja constancia de que las variables del contenido se leen de `process.env` y no de `import.meta.env`.
   `import.meta.env.PUBLIC_BUILD_SHA` (usado en `StatusBar.astro`) sigue funcionando.
3. **URLs protocol-relativas rechazadas.** El contrato admite "rutas que empiecen por `/`"; `//otro-host/x`
   empieza por `/` pero apunta a otro host sin esquema explícito, así que se elimina del atributo.
   `http:`, `https:`, `mailto:`, rutas relativas, `/…` y `#…` sí pasan.
4. **Caracteres de control en la URL.** Antes de mirar el esquema se quitan los caracteres de control y
   de formato: el navegador también los quita, así que `\x01javascript:alert(1)` se trata como
   `javascript:` y se rechaza.
5. **`TMPDIR` no está definido en este entorno.** Las verificaciones 5 y 6 del plan usan
   `"$TMPDIR/inst-demo"`; con `TMPDIR` vacío apuntan a `/inst-demo` y fallan por permisos (queda
   registrado en `verificacion.txt` con `exit=1`). Se corrieron de nuevo exportando `TMPDIR=/tmp` en el
   shell que invoca `verificar.sh`; el comando registrado es exactamente el del plan.
6. **`.gitignore`**: se agregó una regla para `*.superpowers/minimax/*/construccion-*.log` (artefacto del
   arranque de sesión) para dejar `git status` limpio.
7. **Sin patrón de diseño.** El plan dice que la solución no lo amerita y así quedó: dos orígenes fijos
   (instantánea o respaldo local) y funciones puras de validación. El único refactor extra (separar los
   pasos de `verificarInstantanea`) es extracción de métodos, no un patrón.
8. **markdown-it** es la librería de Markdown: no ejecuta nada del contenido, escapa el HTML crudo por
   defecto (`html: false`) y permite filtrar los atributos de enlace e imagen desde el renderizador. El
   filtrado de esquemas es de esta capa, no de la librería (markdown-it solo bloquea `javascript:`,
   `vbscript:`, `file:` y `data:` salvo imágenes).

## Fuera de alcance, sin tocar

`deploy.yml` conserva sus referencias a `FILAMENT_API_*` (el plan las retira en otro plan), igual que
`quality.yml` conserva `FILAMENT_API_TOKEN` en su grep de secretos. No se creó
`config/contenido-clave-publica.pem`: con `CONTENIDO_DIR` y sin `CONTENIDO_CLAVE_PUBLICA` el build falla
cerrado con `firma_invalida`.

## Commits

```
ecb834d feat(contenido): esquema Zod del contrato de contenido v1
01b76c0 feat(contenido): verificación de firma y hashes de la instantánea
0b51fac feat(contenido): render de Markdown a HTML seguro
4930168 feat(contenido): carga de la instantánea y casos por idioma
4f15560 feat(contenido): publica los casos desde la instantánea firmada
e6e9951 refactor(contenido): separa los pasos de verificación de la instantánea
```
