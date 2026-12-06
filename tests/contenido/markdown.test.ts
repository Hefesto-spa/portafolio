import { describe, expect, it } from 'vitest';
import { renderizarMarkdown } from '../../src/lib/contenido/markdown';

describe('renderizarMarkdown', () => {
  it('convierte encabezados, listas, énfasis y código', () => {
    const html = renderizarMarkdown('## Contexto\n\n- uno\n- **dos**\n\n`php artisan`\n\n```\nlinea\n```');
    expect(html).toMatch(/<h2[^>]*>Contexto<\/h2>/);
    expect(html).toMatch(/<li>uno<\/li>/);
    expect(html).toMatch(/<strong>dos<\/strong>/);
    expect(html).toMatch(/<code>php artisan<\/code>/);
    expect(html).toMatch(/<pre>/);
  });

  it('conserva enlaces http y relativos', () => {
    const html = renderizarMarkdown('[a](https://example.org/x) [b](/cases/y/)');
    expect(html).toContain('href="https://example.org/x"');
    expect(html).toContain('href="/cases/y/"');
  });

  it.each([
    '<script>alert(1)</script>',
    'texto <img src=x onerror=alert(1)> más',
    '<iframe src="https://example.org"></iframe>',
    '<a href="https://example.org" onclick="x()">y</a>',
    '<style>body{display:none}</style>',
  ])('no deja pasar HTML crudo: %s', (md) => {
    const html = renderizarMarkdown(md);
    expect(html).not.toMatch(/<(script|img|iframe|a|style)[\s>]/i);
  });

  it.each(['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html;base64,PHNjcmlwdD4=', 'vbscript:x'])(
    'elimina el esquema %s de enlaces e imágenes',
    (url) => {
      const html = renderizarMarkdown(`[x](${url}) ![y](${url})`);
      expect(html).not.toMatch(/(href|src)="\s*(javascript|data|vbscript):/i);
    },
  );
});
