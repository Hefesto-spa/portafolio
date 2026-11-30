import { createHash, generateKeyPairSync, sign, type KeyObject } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export function claves(): { publica: string; privada: KeyObject } {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return { publica: publicKey.export({ type: 'spki', format: 'pem' }).toString(), privada: privateKey };
}

export const casoDemo = {
  slug: 'caso-demo',
  categoria: 'Architecture',
  criticidad: 'high',
  titulo: { es: 'Título demo', en: 'Demo title' },
  resumen: { es: 'Resumen demo', en: 'Demo summary' },
  cuerpo: { es: '## Contexto\n\nTexto de ejemplo.', en: '## Context\n\nSample text.' },
  stack: ['Laravel', 'Astro'],
  publicado_en: '2026-11-20',
};

export function contenidoDemo(extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ esquema: 1, generado_en: '2026-11-29T12:00:00Z', casos: [casoDemo], ...extra });
}

export interface Opciones {
  esquema?: number;
  /** Entradas extra o sobrescritas del mapa `archivos` del manifiesto (ruta → hash). */
  archivosManifiesto?: Record<string, string>;
  /** Fuerza `generado_en` del manifiesto. */
  generadoEn?: string;
  /** Fuerza `conteo.casos` del manifiesto. */
  conteoCasos?: number;
}

/** Cuenta los casos de un `contenido.json` (1 si no es JSON con un arreglo `casos`). */
function contarCasos(datos: string | Buffer | undefined): number {
  if (datos === undefined) return 1;
  try {
    const crudo = JSON.parse(datos.toString('utf8')) as { casos?: unknown };
    return Array.isArray(crudo.casos) ? crudo.casos.length : 1;
  } catch {
    return 1;
  }
}

/** Escribe una instantánea firmada en un directorio temporal y devuelve su ruta. */
export function escribirInstantanea(
  archivos: Record<string, string | Buffer>,
  privada: KeyObject,
  opciones: Opciones = {},
): string {
  const dir = mkdtempSync(join(tmpdir(), 'instantanea-'));
  const hashes: Record<string, string> = {};
  for (const [ruta, datos] of Object.entries(archivos)) {
    const destino = join(dir, ruta);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, datos);
    hashes[ruta] = createHash('sha256').update(datos).digest('hex');
  }
  const manifiesto = JSON.stringify({
    esquema: opciones.esquema ?? 1,
    generado_en: opciones.generadoEn ?? '2026-11-29T12:00:00Z',
    archivos: { ...hashes, ...(opciones.archivosManifiesto ?? {}) },
    conteo: { casos: opciones.conteoCasos ?? contarCasos(archivos['contenido.json']) },
  });
  writeFileSync(join(dir, 'manifiesto.json'), manifiesto);
  writeFileSync(join(dir, 'manifiesto.sig'), sign(null, Buffer.from(manifiesto), privada).toString('base64'));
  return dir;
}
