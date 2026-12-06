# César Bugueño — portafolio

Sitio personal de ingeniería de software y DevSecOps: [https://cesarbugueno.dev](https://cesarbugueno.dev)

**Estado:** en producción desde `main`. El lector de contenido firmado descrito abajo está listo, pero el sitio
publicado sigue generándose desde los Markdown del repositorio hasta que el build reciba las variables `CONTENIDO_*`.

## Qué muestra

Del código al servidor: plataformas desarrolladas, sistemas heredados recuperados y controles de seguridad
diseñados para sostenerse en producción. Los casos cubren recuperación de plataformas, seguridad defensiva y
automatización.

## Stack

- Astro 7, con salida estática.
- React 19 (`@astrojs/react`) y Tailwind 4.
- Animaciones progresivas con GSAP que respetan `prefers-reduced-motion`.
- Contenido desde una instantánea firmada (Ed25519) leída en el build (`CONTENIDO_DIR`), con respaldo en los
  Markdown locales de `src/content/cases/`.

## Privacidad

El sitio no publica registros ni datos de sistemas de terceros; los casos usan datos de demostración. La guarda
`scripts/check-dossier.mjs` impide que el repositorio contenga rutas, hosts y topología de red.

## Requisitos e instalación

- Node.js `>=22.23.4` (el CI usa Node 24).

```sh
npm ci
npm run dev      # servidor local en localhost:4321
```

## Desarrollo

```bash
npm ci
npm run dev
npm run build
node scripts/check-dossier.mjs
```

Node según el campo `engines` de `package.json`.

## Versiones

Instaladas según `package-lock.json` (verificado 2026-11-30):

| Paquete | Versión |
| --- | --- |
| astro | 7.4.12 |
| react / react-dom | 19.3.1 |
| tailwindcss | 4.3.3 |
| zod | 4.6.7 |
| three | 0.186.1 |
| gsap | 3.15.0 |
| vitest | 5.1.2 |
| typescript | 5.9.3 |

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Genera el sitio en `./dist/` |
| `npm run preview` | Sirve el build local |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run typecheck` | Chequeo de tipos (`tsc --noEmit`) |
| `npm run check:motion` | Revisa las reglas de animación |

**Pruebas:** 90 en 11 archivos, todas en verde (contadas con `npx vitest run` el 2026-11-30).

## Contenido del sitio

Los casos de estudio llegan al build como una **instantánea firmada**: un directorio con
`manifiesto.json` (firmado con Ed25519), `manifiesto.sig` y `contenido.json`. El build
verifica la firma, los hashes de cada archivo declarado y que no haya archivos de colado;
si algo falla, **el build aborta**.

Variables de entorno (rutas del entorno de build, leídas de `process.env`, sin prefijo `PUBLIC_`):

| Variable                  | Qué hace                                                                                     |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| `CONTENIDO_DIR`           | Directorio de la instantánea. Si está definido, el contenido viene de ahí y no hay respaldo. |
| `CONTENIDO_CLAVE_PUBLICA` | Ruta al PEM de la clave pública. Por omisión `config/contenido-clave-publica.pem`.           |
| `CONTENIDO_EXIGIR`        | Con `1`, `true` o `yes` no hay respaldo: el build falla si falta `CONTENIDO_DIR`. `0`, `false`, `no` o vacío lo desactivan; cualquier otro valor aborta el build. |
| `CONTENIDO_NO_ANTERIOR_A` | Fecha ISO (opcional). Rechaza instantáneas cuyo `generado_en` sea anterior (contra reposición de una versión vieja). |

Sin `CONTENIDO_DIR` (y sin `CONTENIDO_EXIGIR` activo) el sitio usa como respaldo los Markdown de
`src/content/cases/*.md`.

Para probar el build con una instantánea de demostración (datos inventados, nada se escribe
dentro del repositorio):

```sh
node scripts/instantanea-demo.mjs /tmp/inst-demo
CONTENIDO_DIR=/tmp/inst-demo CONTENIDO_CLAVE_PUBLICA=/tmp/inst-demo.pub.pem npm run build
```

Las rutas de los casos se calculan según el idioma: `/cases/<slug>/` y, para la versión en
inglés de un caso que también existe en español, `/en/cases/<slug>/`.

## Despliegue y CI

El flujo es `develop` → `main` con release: las PR van a `develop` y de ahí sale la publicación.

| Workflow | Cuándo corre | Qué hace |
| --- | --- | --- |
| `quality.yml` | Toda PR | Guarda del dossier, pruebas unitarias, build y búsqueda de secretos en `dist/` |
| `dossier-preview.yml` | PR que toca `src/`, `scripts/` o `package*.json` | Revisión visual en navegador (escritorio y móvil) |
| `deploy.yml` | Push a `main`, a mano o por el evento `cms-updated` | Build y publicación en Cloudflare Pages (proyecto `cesarbugueno-dev`) |

**Fusionar a `main` publica el sitio.** Las credenciales de despliegue viven como secretos del repositorio.

## Documentación

- [`docs/PENDIENTE.md`](docs/PENDIENTE.md): lo que falta y quién lo lleva.
- [`CHANGELOG.md`](CHANGELOG.md): cambios por fecha.
- [`docs/FASE-2-PORTAFOLIO.md`](docs/FASE-2-PORTAFOLIO.md) y los dossiers de `docs/`: diseño editorial y visual.

## Licencia

El código se distribuye bajo licencia MIT. Los textos, casos, imágenes y la marca personal tienen todos los derechos
reservados (ver [`LICENSE`](LICENSE)).

## English summary

Personal portfolio of a software engineer focused on DevSecOps: platform recovery, defensive security and
automation. Built with Astro 7 (static output), React 19, Tailwind 4 and progressive GSAP animations. The code is
MIT-licensed; content and personal branding are all rights reserved. See `LICENSE`.
