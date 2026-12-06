/**
 * Origen de los casos que publica el sitio.
 *
 * Con `CONTENIDO_DIR` el contenido viene de una instantánea firmada (se
 * verifica la firma y los hashes): si algo falla, el build aborta. Sin
 * `CONTENIDO_DIR` se usa el respaldo local de `src/content/cases/*.md`, salvo
 * que `CONTENIDO_EXIGIR` esté activo (1, true o yes; build sin respaldo: aborta). Un valor desconocido
 * también aborta. `CONTENIDO_NO_ANTERIOR_A` (fecha ISO) rechaza instantáneas más antiguas.
 *
 * Las variables son rutas del entorno de build: se leen de `process.env` y por
 * eso no llevan prefijo `PUBLIC_` (ese prefijo publica valores al cliente).
 * Lo que protege la firma es la clave privada, que nunca está en este repo.
 */
import type { MarkdownInstance } from 'astro';
import { readFile } from 'node:fs/promises';
import { casosDesdeContenido, rutaDeCaso, type CaseLang, type CaseStudy, type Criticality } from './casos';
import { resolverOrigen } from './entorno';
import { cargarInstantaneaVerificada } from './instantanea';
import { ErrorDeInstantanea } from './verificar';

export type { CaseStudy, CaseLang, Criticality } from './casos';
export { rutaDeCaso } from './casos';

/** Clave pública por omisión: la real llega con el backend. */
const CLAVE_PUBLICA_POR_OMISION = 'config/contenido-clave-publica.pem';

const CRITICALITIES: Criticality[] = ['low', 'medium', 'high', 'critical'];

function valorEnv(nombre: string): string | undefined {
  const valor = process.env[nombre];
  return valor && valor.trim() !== '' ? valor : undefined;
}

function asCriticality(v: unknown): Criticality {
  return CRITICALITIES.includes(v as Criticality) ? (v as Criticality) : 'medium';
}

function readingTime(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Lee la clave pública; si no se puede leer, la firma no puede validarse. */
async function leerClavePublica(): Promise<string> {
  const ruta = valorEnv('CONTENIDO_CLAVE_PUBLICA') ?? CLAVE_PUBLICA_POR_OMISION;
  try {
    return await readFile(ruta, 'utf8');
  } catch {
    throw new ErrorDeInstantanea(
      'firma_invalida',
      `no se pudo leer la clave pública de contenido en ${JSON.stringify(ruta.slice(0, 200))}`,
    );
  }
}

/** Respaldo local: los Markdown de `src/content/cases/`. */
function casosLocales(): CaseStudy[] {
  const archivos = import.meta.glob<MarkdownInstance<Record<string, unknown>>>('../../content/cases/*.md', {
    eager: true,
  });

  const cargados = Object.entries(archivos).map(([ruta, mod]) => {
    const fm = (mod.frontmatter ?? {}) as Record<string, unknown>;
    const slug = String(fm.slug ?? ruta.split('/').pop()!.replace(/\.md$/, ''));
    const lang: CaseLang = fm.lang === 'en' ? 'en' : 'es';
    return { slug, lang, fm, contenido: mod.Content, crudo: mod.rawContent() };
  });

  const conEspanol = new Set(cargados.filter((c) => c.lang === 'es').map((c) => c.slug));

  return cargados
    .map((c) => ({
      slug: c.slug,
      lang: c.lang,
      category: String(c.fm.category ?? 'General'),
      criticality: asCriticality(c.fm.criticality),
      title: String(c.fm.title ?? ''),
      summary: String(c.fm.summary ?? ''),
      stack: Array.isArray(c.fm.stack) ? c.fm.stack.map(String) : [],
      readingMinutes: readingTime(c.crudo),
      publishedAt: String(c.fm.publishedAt ?? '1970-01-01'),
      href: rutaDeCaso(c.slug, c.lang, conEspanol.has(c.slug)),
      Content: c.contenido,
      source: 'local' as const,
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

let cache: Promise<CaseStudy[]> | undefined;

/** Devuelve todos los casos, más recientes primero. */
export function getCases(): Promise<CaseStudy[]> {
  cache ??= (async () => {
    // `resolverOrigen` interpreta CONTENIDO_EXIGIR siempre: un valor desconocido
    // aborta también con CONTENIDO_DIR definido.
    const origen = resolverOrigen(process.env);

    if (origen.tipo === 'instantanea') {
      try {
        const clave = await leerClavePublica();
        const { contenido } = await cargarInstantaneaVerificada(origen.dir, clave, {
          noAnteriorA: valorEnv('CONTENIDO_NO_ANTERIOR_A'),
        });
        return casosDesdeContenido(contenido);
      } catch (e) {
        const codigo = e instanceof ErrorDeInstantanea ? e.codigo : 'desconocido';
        throw new Error(
          `[contenido] la instantánea configurada no es válida (${codigo}): ${(e as Error).message}`,
          { cause: e },
        );
      }
    }

    if (origen.tipo === 'exigida') {
      throw new Error(
        '[contenido] CONTENIDO_EXIGIR activo y no hay CONTENIDO_DIR definido: no hay contenido para publicar.',
      );
    }

    console.warn('[contenido] sin CONTENIDO_DIR: se usan los casos locales de src/content/cases/ como respaldo.');
    return casosLocales();
  })();
  return cache;
}

export async function getCasesByLang(lang: CaseLang): Promise<CaseStudy[]> {
  return (await getCases()).filter((c) => c.lang === lang);
}
