# César Bugueño — portafolio

Sitio personal de ingeniería de software y DevSecOps: [https://cesarbugueno.dev](https://cesarbugueno.dev)

## Qué muestra

Del código al servidor: plataformas desarrolladas, sistemas heredados recuperados y controles de seguridad
diseñados para sostenerse en producción. Los casos cubren recuperación de plataformas, seguridad defensiva y
automatización.

## Stack

- Astro 7, con salida estática.
- React 19 (`@astrojs/react`) y Tailwind 4.
- Animaciones progresivas con GSAP que respetan `prefers-reduced-motion`.
- Contenido desde Markdown local (`src/content/cases/`) o, durante el build, desde la API REST de un CMS propio
  (variable `FILAMENT_API_URL`).

## Privacidad

El sitio no publica registros ni datos de sistemas de terceros; los casos usan datos de demostración. La guarda
`scripts/check-dossier.mjs` impide que el repositorio contenga rutas, hosts y topología de red.

## Desarrollo

```bash
npm ci
npm run dev
npm run build
node scripts/check-dossier.mjs
```

Node según el campo `engines` de `package.json`.

## Licencia

El código se distribuye bajo licencia MIT. Los textos, casos, imágenes y la marca personal tienen todos los derechos
reservados (ver [`LICENSE`](LICENSE)).

## English summary

Personal portfolio of a software engineer focused on DevSecOps: platform recovery, defensive security and
automation. Built with Astro 7 (static output), React 19, Tailwind 4 and progressive GSAP animations. The code is
MIT-licensed; content and personal branding are all rights reserved. See `LICENSE`.
