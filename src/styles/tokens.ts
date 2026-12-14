// Tokens del rediseño (base: Hefesto UI del diseño + derivados para llegar a WCAG 2.2 AA).
export interface Paleta { bg: string; surface: string; text: string; muted: string; border: string; control: string; link: string; focus: string }

export const tokens: {
  marca: { primary: string; dark: string; accent: string; ember: string; gold: string };
  claro: Paleta; oscuro: Paleta; banda: Paleta;
  cta: { bg: string; fg: string; bgHover: string };
} = {
  marca: { primary: '#44566c', dark: '#223b59', accent: '#feaf84', ember: '#dd7f4b', gold: '#eab02c' },
  claro: { bg: '#f5f6f8', surface: '#ffffff', text: '#1a1d24', muted: '#5a6070', border: '#c8ccd6', control: '#7b849c', link: '#92400e', focus: '#1a1d24' },
  oscuro: { bg: '#0b0f14', surface: '#111620', text: '#e2e8f4', muted: '#7a8ba8', border: '#3a4560', control: '#5f719d', link: '#feaf84', focus: '#feaf84' },
  banda: { bg: '#223b59', surface: '#223b59', text: '#e2e8f4', muted: '#a9b6cc', border: '#3a4560', control: '#8a9bbd', link: '#feaf84', focus: '#feaf84' },
  cta: { bg: '#feaf84', fg: '#0b0f14', bgHover: '#eab02c' },
};

const vars = (prefijo: string, valores: object) =>
  Object.entries(valores).map(([clave, valor]) => `  --pf-${prefijo}${clave}: ${valor};`).join('\n');

export function cssDeTokens(): string {
  const { claro, oscuro, banda, marca, cta } = tokens;
  return `:root {
  color-scheme: light dark;
${vars('', claro)}
${vars('marca-', marca)}
  --pf-cta-bg: ${cta.bg};
  --pf-cta-fg: ${cta.fg};
  --pf-cta-bg-hover: ${cta.bgHover};
  --pf-font-sans: "Inter Variable", system-ui, sans-serif;
  --pf-font-mono: "JetBrains Mono Variable", ui-monospace, monospace;
}
@media (prefers-color-scheme: dark) {
:root {
${vars('', oscuro)}
}
}
.pf-banda {
  color-scheme: dark;
${vars('', banda)}
  background: var(--pf-bg);
  color: var(--pf-text);
}`;
}
