/**
 * Transformación del contenido validado en los casos que consume el sitio.
 *
 * Módulo puro: no importa nada de Astro ni lee archivos. Un caso por cada
 * idioma disponible (título y cuerpo presentes en ese idioma).
 */
import type { Contenido } from './esquema';
import { renderizarMarkdown } from './markdown';
import { ErrorDeInstantanea } from './verificar';

export type Criticality = 'low' | 'medium' | 'high' | 'critical';
export type CaseLang = 'es' | 'en';

export interface CaseStudy {
  slug: string;
  lang: CaseLang;
  category: string;
  criticality: Criticality;
  title: string;
  summary: string;
  stack: string[];
  readingMinutes: number;
  publishedAt: string;
  /** Ruta pública del caso, con barra final. */
  href: string;
  /** HTML ya renderizado (contenido del CMS). */
  html?: string;
  /** Lo completa el respaldo local (Tarea 5); aquí nunca se define. */
  Content?: unknown;
  source: 'cms' | 'local';
}

/** Palabras del Markdown, para estimar el tiempo de lectura. */
function palabras(texto: string): number {
  return texto.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * `/cases/<slug>/` salvo el inglés de un caso que también existe en español:
 * `/en/cases/<slug>/`.
 */
export function rutaDeCaso(slug: string, lang: CaseLang, existeEnEspanol: boolean): string {
  if (lang === 'en' && existeEnEspanol) return `/en/cases/${slug}/`;
  return `/cases/${slug}/`;
}

/** Un CaseStudy por cada idioma disponible de cada caso, más recientes primero. */
export function casosDesdeContenido(contenido: Contenido): CaseStudy[] {
  const salida: CaseStudy[] = [];

  for (const caso of contenido.casos) {
    const existeEnEspanol = caso.titulo.es !== null && caso.cuerpo.es !== null;

    for (const lang of ['es', 'en'] as const) {
      const titulo = caso.titulo[lang];
      const cuerpo = caso.cuerpo[lang];
      if (titulo === null || cuerpo === null) continue;

      salida.push({
        slug: caso.slug,
        lang,
        category: caso.categoria,
        criticality: caso.criticidad,
        title: titulo,
        summary: caso.resumen[lang] ?? '',
        stack: [...caso.stack],
        readingMinutes: Math.max(1, Math.round(palabras(cuerpo) / 200)),
        publishedAt: caso.publicado_en,
        href: rutaDeCaso(caso.slug, lang, existeEnEspanol),
        html: renderizarMarkdown(cuerpo),
        source: 'cms',
      });
    }
  }

  const rutas = new Set<string>();
  for (const caso of salida) {
    if (rutas.has(caso.href)) {
      throw new ErrorDeInstantanea('contenido_invalido', `dos casos comparten la ruta ${JSON.stringify(caso.href)}`);
    }
    rutas.add(caso.href);
  }

  return salida.sort(
    (a, b) =>
      b.publishedAt.localeCompare(a.publishedAt) ||
      a.slug.localeCompare(b.slug) ||
      (a.lang === b.lang ? 0 : a.lang === 'es' ? -1 : 1),
  );
}
