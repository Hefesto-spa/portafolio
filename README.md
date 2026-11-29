# Portafolio — Astro

Sitio estático (Astro + React + Tailwind) del portafolio de ingeniería de César Bugueño.

## 🧞 Comandos

Todos se ejecutan desde la raíz del proyecto:

| Comando                   | Acción                                                        |
| :------------------------ | :------------------------------------------------------------ |
| `npm install`             | Instala dependencias                                           |
| `npm run dev`             | Levanta el servidor de desarrollo en `localhost:4321`          |
| `npm run build`           | Compila el sitio a `./dist/`                                   |
| `npm run preview`         | Sirve el build localmente, antes de publicar                   |
| `npm test`                | Corre las pruebas unitarias (Vitest)                           |
| `npm run check:motion`    | Verifica las reglas de movimiento                               |
| `npm run astro ...`       | CLI de Astro (`add`, `check`, `--help`)                        |

## 📦 Contenido del sitio

Los casos de estudio llegan al build como una **instantánea firmada**: un directorio con
`manifiesto.json` (firmado con Ed25519), `manifiesto.sig` y `contenido.json`. El build
verifica la firma, los hashes de cada archivo declarado y que no haya archivos de colado;
si algo falla, **el build aborta**.

Variables de entorno (leídas del entorno del build, nunca con prefijo `PUBLIC_`):

| Variable                | Qué hace                                                                                              |
| :---------------------- | :---------------------------------------------------------------------------------------------------- |
| `CONTENIDO_DIR`         | Directorio de la instantánea. Si está definido, el contenido viene de ahí y no hay respaldo.            |
| `CONTENIDO_CLAVE_PUBLICA` | Ruta al PEM de la clave pública. Por omisión `config/contenido-clave-publica.pem`.                    |
| `CONTENIDO_EXIGIR`      | Con `1` no hay respaldo: el build falla si falta `CONTENIDO_DIR`.                                      |

Sin `CONTENIDO_DIR` (y sin `CONTENIDO_EXIGIR=1`) el sitio usa como respaldo los Markdown de
`src/content/cases/*.md`.

Para probar el build con una instantánea de demostración (datos inventados, nada se escribe
dentro del repositorio):

```sh
node scripts/instantanea-demo.mjs /tmp/inst-demo
CONTENIDO_DIR=/tmp/inst-demo CONTENIDO_CLAVE_PUBLICA=/tmp/inst-demo.pub.pem npm run build
```

Las rutas de los casos se calculan según el idioma: `/cases/<slug>/` y, para la versión en
inglés de un caso que también existe en español, `/en/cases/<slug>/`.

## 👀 Documentación

La documentación completa de Astro está en <https://docs.astro.build>.
