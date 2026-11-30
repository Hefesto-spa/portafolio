# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm test`                | Runs the unit test suite (Vitest)                |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 📦 Contenido del sitio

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

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
