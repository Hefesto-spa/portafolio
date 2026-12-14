import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { SITE } from '../../src/data/site';
import { cssDeTokens } from '../../src/styles/tokens';

const raiz = fileURLToPath(new URL('../..', import.meta.url));
const paginas: Record<'es' | 'en', string> = { es: '', en: '' };

beforeAll(() => {
  execFileSync('npx', ['astro', 'build'], { cwd: raiz, stdio: 'pipe', env: { ...process.env, PUBLIC_BUILD_SHA: 'test' } });
  paginas.es = readFileSync(join(raiz, 'dist/index.html'), 'utf8');
  paginas.en = readFileSync(join(raiz, 'dist/en/index.html'), 'utf8');
}, 300_000);

const etiquetas = (html: string, tag: string) => html.match(new RegExp(`<${tag}\\b[^>]*>`, 'gi')) ?? [];
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const escaparRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const seccion = (html: string, id: string) => {
  const m = new RegExp(`<(section|footer)\\b[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)</\\1>`).exec(html);
  expect(m, `falta la sección #${id}`).not.toBeNull();
  return m![2];
};

const casos = {
  es: { lang: 'es-CL', h1: ['Construyo.', 'Recupero.', 'Protejo.'], otro: { href: '/en/', hreflang: 'en' }, decisiones: 'Decisiones de ingeniería', sector: 'Sector público' },
  en: { lang: 'en-US', h1: ['Build.', 'Recover.', 'Secure.'], otro: { href: '/', hreflang: 'es' }, decisiones: 'Engineering decisions', sector: 'Public sector' },
} as const;

for (const idioma of ['es', 'en'] as const) {
  const c = casos[idioma];
  describe(`portada ${idioma}`, () => {
    const html = () => paginas[idioma];

    it('idioma del documento y un solo h1 con las tres palabras', () => {
      expect(html()).toMatch(new RegExp(`<html\\b[^>]*lang="${c.lang}"`));
      const h1 = html().match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g) ?? [];
      expect(h1).toHaveLength(1);
      expect(h1[0]).toMatch(/id="h-hero"/);
      for (const p of c.h1) expect(texto(h1[0]!)).toContain(p);
    });

    it('secciones, navegación, skip link e idioma alternativo', () => {
      for (const id of ['casos', 'capacidades', 'ecosistema', 'trayectoria', 'contacto']) seccion(html(), id);
      for (const id of ['casos', 'capacidades', 'ecosistema', 'contacto']) expect(html()).toContain(`href="#${id}"`);
      expect(html()).toMatch(/<a\b[^>]*href="#main"/);
      expect(html()).toMatch(/<main\b[^>]*id="main"/);
      const alterno = etiquetas(html(), 'a').find((a) => a.includes(`href="${c.otro.href}"`) && a.includes(`hreflang="${c.otro.hreflang}"`));
      expect(alterno).toBeDefined();
    });

    it('menú móvil con details y summary etiquetado', () => {
      expect(html()).toMatch(/<details\b[^>]*data-menu-movil[^>]*>\s*<summary\b[^>]*aria-label="[^"]+"/);
    });

    it('sin marcadores del diseño ni nombres vetados', () => {
      for (const prohibido of ['/_blob/', '[CORREO', '[LinkedIn', '#linkedin', 'support.js', '<x-dc', 'mailto:[', 'KraftDo']) {
        expect(html()).not.toContain(prohibido);
      }
    });

    it('imágenes con dimensiones y alt; video sin autoplay, con póster y botón', () => {
      expect(etiquetas(html(), 'img').length).toBeGreaterThanOrEqual(2);
      expect(html()).toMatch(/<source\b[^>]*media="\(max-width: 900px\)"[^>]*srcset="\/media\/next-ia\/movil\.webp"/);
      for (const img of etiquetas(html(), 'img')) {
        expect(img).toMatch(/\bwidth="\d+"/);
        expect(img).toMatch(/\bheight="\d+"/);
        expect(img).toMatch(/\balt="[^"]*"/);
      }
      const videos = etiquetas(html(), 'video');
      expect(videos).toHaveLength(1);
      const v = videos[0];
      for (const re of [/\bid="video-nextia"/, /\baria-label="[^"]+"/, /\bpreload="none"/, /\bmuted\b/, /\bloop\b/, /\bplaysinline\b/, /\bposter="\/media\/next-ia\/hero-poster\.webp"/, /\bwidth="1280"/, /\bheight="720"/]) {
        expect(v).toMatch(re);
      }
      expect(v).not.toMatch(/\bautoplay\b/);
      const boton = etiquetas(html(), 'button').find((b) => b.includes('aria-controls="video-nextia"'));
      expect(boton).toMatch(/aria-pressed="false"/);
      expect(boton).toMatch(/\bhidden\b/);
    });

    it('skip link en el idioma de la página', () => {
      const rotulo = idioma === 'es' ? 'Saltar al contenido' : 'Skip to content';
      expect(html()).toMatch(new RegExp(`<a\\b[^>]*href="#main"[^>]*>\\s*${rotulo}\\s*<`));
    });

    it('hero: contenedor de escena, póster y botón de pausa oculto sin JS', () => {
      expect(html()).toMatch(/data-hero-escena/);
      expect(html()).toMatch(/data-hero-poster/);
      const pausa = etiquetas(html(), 'button').find((b) => b.includes('data-hero-pausa'));
      expect(pausa).toBeDefined();
      expect(pausa).toMatch(/\bhidden\b/);
      expect(pausa).toMatch(/aria-pressed="false"/);
    });

    it('casos con decisiones de ingeniería y trayectoria de seis filas', () => {
      const casosHtml = seccion(html(), 'casos');
      const resumenes = (casosHtml.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/g) ?? []).filter((s) => texto(s).includes(c.decisiones));
      expect(resumenes.length).toBeGreaterThanOrEqual(3);
      const tray = seccion(html(), 'trayectoria');
      const ol = /<ol\b[^>]*>([\s\S]*?)<\/ol>/.exec(tray);
      expect(ol).not.toBeNull();
      expect(ol![1].match(/<li\b/g) ?? []).toHaveLength(6);
      expect(texto(tray)).toContain(c.sector);
      expect(texto(tray)).toContain('NFC/QR');
    });

    it('Next-IA solo enlazado si está publicado', () => {
      for (const sitio of [SITE.nextIa, SITE.nextIaSitios]) {
        const host = new URL(sitio.url).host;
        const enlazado = new RegExp(`href="https?://${escaparRegExp(host)}`).test(html());
        expect(enlazado).toBe(sitio.publicado);
      }
      expect(texto(html())).toContain('Next-IA');
      if (!SITE.nextIa.publicado) expect(texto(seccion(html(), 'casos'))).not.toMatch(/en producción|in production/i);
    });

    it('contacto, GitHub con rel=me y enlaces externos seguros', () => {
      const pie = seccion(html(), 'contacto');
      expect(pie).toContain(`href="${SITE.contacto}"`);
      const gh = etiquetas(pie, 'a').find((a) => a.includes(`href="${SITE.github}"`));
      expect(gh).toMatch(/rel="[^"]*\bme\b[^"]*"/);
      if (SITE.linkedin === null) expect(html().toLowerCase()).not.toContain('linkedin');
      for (const a of etiquetas(html(), 'a').filter((x) => /target="_blank"/.test(x))) {
        expect(a).toMatch(/rel="[^"]*\bnoopener\b[^"]*"/);
      }
    });

    it('tokens inline y sin precarga de three/gsap en el HTML inicial', () => {
      const norm = (t: string) => t.replace(/\s+/g, ' ').trim();
      expect(norm(html())).toContain(norm(cssDeTokens()));
      expect(html()).not.toMatch(/rel="modulepreload"/);
      expect(html()).not.toMatch(/<script\b[^>]*src="[^"]*(three|gsap)/i);
    });
  });
}

describe('archivo de casos y estilos', () => {
  it('las portadas enlazan a los casos publicados', () => {
    const dir = join(raiz, 'dist/cases');
    expect(existsSync(dir)).toBe(true);
    const slugs = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    expect(slugs.length).toBeGreaterThan(0);
    expect(slugs.some((s) => paginas.es.includes(`href="/cases/${s}/"`))).toBe(true);
    expect(/href="\/(en\/)?cases\/[^"]+\/"/.test(paginas.en)).toBe(true);
  });

  it('los recursos publicados tienen un peso acotado', () => {
    const dir = join(raiz, 'public/media/next-ia');
    for (const f of readdirSync(dir)) {
      const peso = statSync(join(dir, f)).size;
      if (/\.(webm|mp4)$/.test(f)) expect(peso, f).toBeLessThan(3 * 1024 * 1024);
      if (/\.webp$/.test(f)) expect(peso, f).toBeLessThan(400 * 1024);
    }
    expect(existsSync(join(raiz, 'docs/disenos/portafolio-rediseno/assets/hero-loop.mp4'))).toBe(false);
  });

  it('la portada pinta su propio body y no usa colores literales', () => {
    const dir = join(raiz, 'dist/_astro');
    const css = [
      ...readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8')),
      ...(paginas.es.match(/<style\b[^>]*>([\s\S]*?)<\/style>/g) ?? []),
    ].join('\n');
    expect(css).toMatch(/\.pf-pagina\{[^}]*background:var\(--pf-bg\)/);
    for (const ruta of ['src/styles/portafolio.css', 'src/components/Landing.astro']) {
      const fuente = readFileSync(join(raiz, ruta), 'utf8');
      expect(fuente, ruta).not.toMatch(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/i);
      expect(fuente, ruta).not.toMatch(/\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(/i);
      expect(fuente, ruta).not.toMatch(/color\s*:\s*var\(--pf-marca-accent\)/);
    }
    expect(paginas.es).toMatch(/<body\b[^>]*class="[^"]*\bpf-pagina\b/);
  });
});

describe('escaparRegExp', () => {
  it('escapa todos los metacaracteres, incluida la barra invertida', () => {
    const crudo = 'a.b\\c*(d)+[e]?^$|{f}';
    expect(escaparRegExp(crudo)).toBe('a\\.b\\\\c\\*\\(d\\)\\+\\[e\\]\\?\\^\\$\\|\\{f\\}');
    expect(new RegExp(`^(?:${escaparRegExp(crudo)})$`).test(crudo)).toBe(true);
    expect(new RegExp(`^(?:${escaparRegExp('a|b')})$`).test('a')).toBe(false);
    expect(new RegExp(`^${escaparRegExp('a.b')}$`).test('aXb')).toBe(false);
  });
});
