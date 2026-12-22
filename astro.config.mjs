// @ts-check
import { createHash } from 'node:crypto';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { cssDeTokens } from './src/styles/tokens';

// Astro no calcula el hash de los `<style is:inline>`: se saca de la misma función que lo emite.
/** @type {`sha256-${string}`} */
const hashDeTokens = `sha256-${createHash('sha256').update(cssDeTokens()).digest('base64')}`;

// https://astro.build/config
export default defineConfig({
  site: 'https://cesarbugueno.dev',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [react(), sitemap({ i18n: { defaultLocale: 'es', locales: { es: 'es-CL', en: 'en-US' } } })],
  // La política va en un <meta> por página porque GitHub Pages no lee `_headers`.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "media-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      styleDirective: { hashes: [hashDeTokens] },
    },
  },
  vite: {
    plugins: [tailwindcss()],
    // Las fuentes nunca como `data:`: `font-src` solo admite 'self'.
    build: { assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined) },
  },
});
