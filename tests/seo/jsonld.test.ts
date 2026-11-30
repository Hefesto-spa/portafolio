import { describe, expect, it } from 'vitest';
import { serializarJsonLd } from '../../src/lib/seo/jsonld';

describe('serializarJsonLd', () => {
  const malicioso = {
    headline: '</script><script>alert(1)</script>',
    description: 'a & b <!-- c --> \u2028 \u2029 ]]>',
  };

  it('no deja ningún carácter capaz de cerrar o abrir marcado', () => {
    const salida = serializarJsonLd(malicioso);
    expect(salida).not.toMatch(/[<>&\u2028\u2029]/);
    expect(salida.toLowerCase()).not.toContain('</script');
  });

  it('sigue siendo el mismo JSON al parsearlo', () => {
    expect(JSON.parse(serializarJsonLd(malicioso))).toEqual(malicioso);
  });

  it('SEO.astro ya no serializa JSON-LD con JSON.stringify a secas', async () => {
    const { readFile } = await import('node:fs/promises');
    const fuente = await readFile('src/components/SEO.astro', 'utf8');
    expect(fuente).toContain('serializarJsonLd(jsonLd)');
    expect(fuente).not.toContain('set:html={JSON.stringify(');
  });
});
