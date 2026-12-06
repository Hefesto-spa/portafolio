import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const WORKFLOWS = '.github/workflows';

/** Runner propio: hardware que hay que pagar y mantener. */
const RUNNER_PROPIO = /self-hosted|xeon-ci|RUNNER_CI/;

/** Version fija del runner hospedado. `latest` cambia sola y rompe pruebas. */
const RUNNER_FIJO = 'ubuntu-24.04';

/** Job agregador que el ruleset de la organizacion exige. */
const AGREGADOR = 'ci-listo';

/** Workflows de despliegue: no son CI, pero igual usan version fija. */
const ES_CI = (archivo: string) => archivo === 'quality.yml';

type Job = { 'runs-on'?: unknown; needs?: unknown };

function workflows(): string[] {
  return readdirSync(WORKFLOWS).filter((f) => f.endsWith('.yml') || f.endsWith('.yaml')).sort();
}

function jobsDe(archivo: string): Record<string, Job> {
  const texto = readFileSync(join(WORKFLOWS, archivo), 'utf8');
  const doc = parse(texto) as { jobs?: Record<string, Job> };
  return doc.jobs ?? {};
}

function needsDe(job: Job): string[] {
  if (Array.isArray(job.needs)) return job.needs.map(String);
  if (typeof job.needs === 'string') return [job.needs];
  return [];
}

describe('politica de workflows', () => {
  it('ningun job usa un runner propio', () => {
    const malos: string[] = [];
    for (const archivo of workflows()) {
      for (const [nombre, job] of Object.entries(jobsDe(archivo))) {
        const runner = String(job['runs-on'] ?? '');
        if (RUNNER_PROPIO.test(runner)) malos.push(`${archivo}:${nombre} usa ${runner}`);
      }
    }
    expect(malos).toEqual([]);
  });

  it('el runner es la version fija, no latest', () => {
    const flojos: string[] = [];
    for (const archivo of workflows()) {
      for (const [nombre, job] of Object.entries(jobsDe(archivo))) {
        const runner = String(job['runs-on'] ?? '');
        if (runner && runner !== RUNNER_FIJO) flojos.push(`${archivo}:${nombre} usa ${runner}`);
      }
    }
    expect(flojos).toEqual([]);
  });

  it('quality.yml tiene el agregador «CI listo» con todos los jobs', () => {
    const jobs = jobsDe('quality.yml');
    expect(Object.keys(jobs)).toContain(AGREGADOR);
    const declarados = Object.keys(jobs).filter((n) => n !== AGREGADOR);
    const needs = needsDe(jobs[AGREGADOR]);
    expect(declarados.filter((n) => !needs.includes(n))).toEqual([]);
  });

  it('quality.yml corre en develop y en main', () => {
    const texto = readFileSync(join(WORKFLOWS, 'quality.yml'), 'utf8');
    const doc = parse(texto) as {
      on?: { push?: { branches?: string[] }; pull_request?: { branches?: string[] } };
    };
    expect(doc.on?.pull_request?.branches ?? []).toContain('develop');
    expect(doc.on?.push?.branches ?? []).toContain('develop');
  });

  it('los workflows de CI son los que el agregador cubre', () => {
    expect(workflows().filter(ES_CI)).toEqual(['quality.yml']);
  });
});
