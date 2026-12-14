import { describe, expect, it } from 'vitest';
import { cssDeTokens, tokens, type Paleta } from '../../src/styles/tokens';

function canal(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function luminancia(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`color no es #rrggbb: ${hex}`);
  const n = parseInt(m[1], 16);
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}
function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const temas: Array<[string, Paleta]> = [
  ['claro', tokens.claro],
  ['oscuro', tokens.oscuro],
  ['banda', tokens.banda],
];

describe('tokens del rediseño', () => {
  it('los valores base vienen de Hefesto UI (diseño) sin cambios', () => {
    expect(tokens.marca).toEqual({ primary: '#44566c', dark: '#223b59', accent: '#feaf84', ember: '#dd7f4b', gold: '#eab02c' });
    expect(tokens.claro.bg).toBe('#f5f6f8');
    expect(tokens.claro.surface).toBe('#ffffff');
    expect(tokens.claro.text).toBe('#1a1d24');
    expect(tokens.oscuro.bg).toBe('#0b0f14');
    expect(tokens.oscuro.surface).toBe('#111620');
    expect(tokens.oscuro.text).toBe('#e2e8f4');
    expect(tokens.banda.bg).toBe('#223b59');
  });

  for (const [nombre, p] of temas) {
    it(`${nombre}: texto, texto atenuado y enlaces llegan a 4.5:1 sobre bg y surface`, () => {
      for (const fondo of [p.bg, p.surface]) {
        expect(contraste(p.text, fondo)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(p.muted, fondo)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(p.link, fondo)).toBeGreaterThanOrEqual(4.5);
      }
    });
    it(`${nombre}: foco y borde de controles llegan a 3:1 sobre bg y surface`, () => {
      for (const fondo of [p.bg, p.surface]) {
        expect(contraste(p.focus, fondo)).toBeGreaterThanOrEqual(3);
        expect(contraste(p.control, fondo)).toBeGreaterThanOrEqual(3);
      }
    });
  }

  it('el botón principal (y su hover) llega a 4.5:1, y su fondo a 3:1 sobre la banda', () => {
    expect(contraste(tokens.cta.fg, tokens.cta.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(tokens.cta.fg, tokens.cta.bgHover)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(tokens.cta.bg, tokens.banda.bg)).toBeGreaterThanOrEqual(3);
  });

  it('cssDeTokens declara cada token en su bloque', () => {
    const css = cssDeTokens();
    expect(css).toMatch(/color-scheme:\s*light dark/);
    const bloque = (re: RegExp) => {
      const m = re.exec(css);
      expect(m, `falta el bloque ${re}`).not.toBeNull();
      return m![1];
    };
    const raiz = bloque(/^\s*:root\s*\{([^}]*)\}/m);
    const oscuro = bloque(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/);
    const banda = bloque(/\.pf-banda\s*\{([^}]*)\}/);
    for (const [clave, valor] of Object.entries(tokens.claro)) expect(raiz).toContain(`--pf-${clave}: ${valor};`);
    for (const [clave, valor] of Object.entries(tokens.oscuro)) expect(oscuro).toContain(`--pf-${clave}: ${valor};`);
    for (const [clave, valor] of Object.entries(tokens.banda)) expect(banda).toContain(`--pf-${clave}: ${valor};`);
    for (const [clave, valor] of Object.entries(tokens.marca)) expect(raiz).toContain(`--pf-marca-${clave}: ${valor};`);
    expect(raiz).toContain(`--pf-cta-bg: ${tokens.cta.bg};`);
    expect(raiz).toContain(`--pf-cta-fg: ${tokens.cta.fg};`);
    expect(raiz).toContain(`--pf-cta-bg-hover: ${tokens.cta.bgHover};`);
  });
});
