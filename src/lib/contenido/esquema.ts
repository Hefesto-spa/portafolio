/**
 * Esquema del contrato de contenido (versión 1) y del manifiesto que lo firma.
 *
 * Reglas del contrato:
 * - `esquema` distinto de 1 es incompatible (el manifiesto se chequea aparte para
 *   poder distinguir `esquema_incompatible` de `manifiesto_invalido`).
 * - Campo bilingüe: objeto con `es` y `en`, cada uno texto no vacío o `null`.
 *   Todo campo bilingüe exige al menos un idioma presente; la única excepción es
 *   `resumen`, que puede estar vacío en ambos (se trata como cadena vacía).
 * - Las claves desconocidas se ignoran: el contrato crece sin romper.
 *
 * Todos los tipos se derivan con `z.infer`: no hay tipos escritos a mano en paralelo.
 */
import { z } from 'zod';

/** Versión del contrato que este lector entiende. */
export const VERSION_ESQUEMA = 1;

/** Fecha ISO 8601: `AAAA-MM-DD` o fecha-hora completa. */
const FechaISO = z.string().refine(
  (valor) => /^\d{4}-\d{2}-\d{2}(T.+)?$/.test(valor) && !Number.isNaN(Date.parse(valor)),
  { message: 'fecha inválida' },
);

/** Texto presente (no vacío) en un idioma. */
const Texto = z.string().min(1);

/** Campo bilingüe: `es` y `en`, cada uno texto no vacío o `null`. */
export const EsquemaBilingue = z.object({
  es: Texto.nullable(),
  en: Texto.nullable(),
});

/** Campo bilingüe que además exige que al menos un idioma esté presente. */
const BilingueConIdioma = EsquemaBilingue.refine((v) => v.es !== null || v.en !== null, {
  message: 'al menos un idioma debe estar presente',
});

export const EsquemaCaso = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  categoria: z.string().min(1),
  criticidad: z.enum(['low', 'medium', 'high', 'critical']),
  titulo: BilingueConIdioma,
  resumen: EsquemaBilingue,
  cuerpo: BilingueConIdioma,
  stack: z.array(z.string()),
  publicado_en: FechaISO,
});

export const EsquemaMedio = z.object({
  ruta: z
    .string()
    .regex(/^medios\/[^\s]+$/, 'la ruta debe estar bajo medios/')
    .refine((ruta) => !ruta.split('/').includes('..'), 'la ruta no puede salir de medios/'),
  tipo: z.string().min(1),
  alt: BilingueConIdioma,
});

export const EsquemaContenido = z.object({
  esquema: z.literal(VERSION_ESQUEMA),
  generado_en: FechaISO,
  casos: z.array(EsquemaCaso),
  medios: z.array(EsquemaMedio).default([]),
});

export const EsquemaManifiesto = z.object({
  esquema: z.number().int(),
  generado_en: FechaISO,
  archivos: z.record(z.string(), z.string().regex(/^[0-9a-f]{64}$/, 'hash sha256 en minúsculas')),
  conteo: z.object({ casos: z.number().int().nonnegative() }).partial().default({}),
});

export type Bilingue = z.infer<typeof EsquemaBilingue>;
export type Caso = z.infer<typeof EsquemaCaso>;
export type Medio = z.infer<typeof EsquemaMedio>;
export type Contenido = z.infer<typeof EsquemaContenido>;
export type Manifiesto = z.infer<typeof EsquemaManifiesto>;
