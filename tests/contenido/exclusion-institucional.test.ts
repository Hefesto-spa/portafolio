import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// El portafolio solo menciona la experiencia en el sector público de forma genérica:
// sin nombrar a la institución empleadora, sus sistemas ni su código.
const PROHIBIDO = /graneros|municipalidad|municipality|muni-kit/i;

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

describe('exclusión institucional', () => {
  it('ningún archivo publicado de src/ ni public/ nombra a la institución empleadora', () => {
    const texto = ['src', 'public']
      .flatMap(archivos)
      .filter((ruta) => /\.(ts|tsx|astro|md|mdx|json|html|txt|xml|svg)$/.test(ruta))
      .filter((ruta) => PROHIBIDO.test(readFileSync(ruta, 'utf8')));
    expect(texto).toEqual([]);
  });
});
