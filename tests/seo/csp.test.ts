import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import config from '../../astro.config.mjs';
import { cssDeTokens } from '../../src/styles/tokens';

const csp = typeof config.security?.csp === 'object' ? config.security.csp : undefined;

describe('cabecera CSP', () => {
  it('_headers impide enmarcar el sitio y conserva las demás cabeceras', async () => {
    const headers = await readFile('public/_headers', 'utf8');
    for (const linea of [
      "Content-Security-Policy: frame-ancestors 'none'",
      'X-Frame-Options: DENY',
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
      'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload',
    ]) {
      expect(headers).toContain(`\n  ${linea}`);
    }
  });

  it('la configuración declara las directivas que Astro no genera', () => {
    expect(csp?.directives).toEqual([
      "default-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "media-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ]);
  });

  it('ni script ni style admiten unsafe-inline o unsafe-eval', () => {
    expect(csp).toBeDefined();
    expect(JSON.stringify(csp)).not.toMatch(/unsafe-(inline|eval|hashes)/);
  });

  it('el hash del estilo de tokens sale de cssDeTokens()', () => {
    const hash = `sha256-${createHash('sha256').update(cssDeTokens()).digest('base64')}`;
    expect(csp?.styleDirective?.hashes).toContain(hash);
  });
});
