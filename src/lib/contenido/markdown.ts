/**
 * Render de Markdown a HTML seguro para el cuerpo de los casos.
 *
 * Librería: markdown-it. Se elige porque no ejecuta nada del contenido (no hay
 * plantilla ni expression evaluable), escapa el HTML crudo por defecto
 * (`html: false`) y expone reglas de renderizador para filtrar los atributos
 * de enlace e imagen. El filtrado de esquemas es de esta capa, no de la
 * librería: markdown-it solo bloquea `javascript:`, `vbscript:`, `file:` y
 * `data:` (salvo imágenes), y aquí el permiso es más estrecho.
 */
import MarkdownIt from 'markdown-it';

/** Únicos esquemas de URL admitidos en enlaces e imágenes. */
const ESQUEMAS_PERMITIDOS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Esquema de una URL, o `null` si es relativa.
 * Se ignoran los caracteres de control antes de mirar: el navegador los quita
 * de la URL, así que un `javascript:` preceded de control debe contar igual.
 */
function esquemaDe(url: string): string | null {
  const limpio = url.replace(/[\p{Cc}\p{Cf}]/gu, '');
  const encontrado = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(limpio);
  return encontrado ? `${encontrado[1].toLowerCase()}:` : null;
}

/** ¿La URL puede quedar en el atributo `href`/`src`? */
function urlPermitida(url: string): boolean {
  const valor = url.trim();
  if (valor === '') return false;
  if (valor.startsWith('#')) return true;
  // `//host/x` es protocolo relativo: apunta a otro host sin esquema explícito.
  if (valor.startsWith('//')) return false;
  if (valor.startsWith('/')) return true;
  const esquema = esquemaDe(valor);
  if (esquema === null) return true;
  return ESQUEMAS_PERMITIDOS.has(esquema);
}

const markdownIt = new MarkdownIt({ html: false, linkify: false, typographer: false, breaks: false });

markdownIt.renderer.rules.link_open = (tokens, idx, options, env, slf) => {
  const token = tokens[idx];
  const href = token.attrGet('href');
  if (href !== null && !urlPermitida(String(href))) {
    token.attrs = (token.attrs ?? []).filter(([nombre]) => nombre !== 'href');
  }
  return slf.renderToken(tokens, idx, options);
};

markdownIt.renderer.rules.image = (tokens, idx, options, env, slf) => {
  const token = tokens[idx];
  const attrs = token.attrs;
  if (attrs) {
    const indiceAlt = token.attrIndex('alt');
    const alt = indiceAlt >= 0 ? attrs[indiceAlt] : undefined;
    if (alt) alt[1] = slf.renderInlineAsText(token.children ?? [], options, env);
  }
  const src = token.attrGet('src');
  if (src !== null && !urlPermitida(String(src))) {
    token.attrs = (token.attrs ?? []).filter(([nombre]) => nombre !== 'src');
  }
  return slf.renderToken(tokens, idx, options);
};

/** Convierte Markdown en HTML. El HTML crudo del contenido nunca pasa como HTML. */
export function renderizarMarkdown(md: string): string {
  return markdownIt.render(md);
}
