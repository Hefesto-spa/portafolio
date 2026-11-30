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

/** Caracteres de control: U+0000-U+001F, U+007F, U+2028 y U+2029. */
const CONTROL = /[\u0000-\u001F\u007F\u2028\u2029]/;
/** Igual, pero permite salto de línea (U+000A) y tabulación (U+0009). */
const CONTROL_SALVO_LINEA = /[\u0000-\u0008\u000B-\u001F\u007F\u2028\u2029]/;

/** Texto de una línea: no vacío, acotado y sin caracteres de control. */
const textoLinea = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((v) => !CONTROL.test(v), { message: 'caracteres de control no permitidos' });

/** Texto de varias líneas: admite `\n` y `\t`, no otros caracteres de control. */
const textoCuerpo = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((v) => !CONTROL_SALVO_LINEA.test(v), { message: 'caracteres de control no permitidos' });

const exigeIdioma = (v: { es: string | null; en: string | null }) => v.es !== null || v.en !== null;
const MENSAJE_IDIOMA = { message: 'al menos un idioma debe estar presente' };

/** Campo bilingüe genérico (sin reglas nuevas): `alt` de los medios. */
export const EsquemaBilingue = z.object({
  es: z.string().min(1).nullable(),
  en: z.string().min(1).nullable(),
});

const Titulo = z.object({ es: textoLinea(200).nullable(), en: textoLinea(200).nullable() }).refine(exigeIdioma, MENSAJE_IDIOMA);
const Resumen = z.object({ es: textoLinea(600).nullable(), en: textoLinea(600).nullable() });
const Cuerpo = z.object({ es: textoCuerpo(200_000).nullable(), en: textoCuerpo(200_000).nullable() }).refine(exigeIdioma, MENSAJE_IDIOMA);
const BilingueConIdioma = EsquemaBilingue.refine(exigeIdioma, MENSAJE_IDIOMA);

export const EsquemaCaso = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  categoria: textoLinea(60),
  criticidad: z.enum(['low', 'medium', 'high', 'critical']),
  titulo: Titulo,
  resumen: Resumen,
  cuerpo: Cuerpo,
  stack: z.array(textoLinea(40)).max(30),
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
  casos: z
    .array(EsquemaCaso)
    .max(500)
    .superRefine((casos, ctx) => {
      const vistos = new Set<string>();
      casos.forEach((caso, i) => {
        if (vistos.has(caso.slug)) {
          ctx.addIssue({ code: 'custom', message: 'slug duplicado', path: [i, 'slug'] });
        }
        vistos.add(caso.slug);
      });
    }),
  medios: z.array(EsquemaMedio).default([]),
});

export const EsquemaManifiesto = z.object({
  esquema: z.number().int(),
  generado_en: FechaISO,
  archivos: z
    .record(z.string(), z.string().regex(/^[0-9a-f]{64}$/, 'hash sha256 en minúsculas'))
    .refine((a) => Object.keys(a).length <= 2000, { message: 'demasiados archivos' }),
  conteo: z.object({ casos: z.number().int().nonnegative() }).partial().default({}),
});

export type Bilingue = z.infer<typeof EsquemaBilingue>;
export type Caso = z.infer<typeof EsquemaCaso>;
export type Medio = z.infer<typeof EsquemaMedio>;
export type Contenido = z.infer<typeof EsquemaContenido>;
export type Manifiesto = z.infer<typeof EsquemaManifiesto>;
