export interface Capacidades { reducirMovimiento: boolean; webgl2: boolean; anchoVentana: number; ahorroDatos: boolean; nucleos?: number; memoriaGb?: number }

/** Heurística conservadora del diseño: ante la duda de un equipo modesto, queda el póster. */
export function escenaPermitida(c: Capacidades): boolean {
  return !c.reducirMovimiento && c.webgl2 && c.anchoVentana > 640 && !c.ahorroDatos
    && !(c.nucleos !== undefined && c.nucleos <= 4)
    && !(c.memoriaGb !== undefined && c.memoriaGb <= 4);
}

function hayWebgl2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { powerPreference: 'low-power' });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

export function leerCapacidades(): Capacidades {
  const equipo = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return {
    reducirMovimiento: matchMedia('(prefers-reduced-motion: reduce)').matches,
    webgl2: hayWebgl2(),
    anchoVentana: window.innerWidth,
    ahorroDatos: equipo.connection?.saveData === true,
    nucleos: equipo.hardwareConcurrency,
    memoriaGb: equipo.deviceMemory,
  };
}

export const SECUENCIA = { total: 2.4, forja: [0.2, 1.4], temple: [1.4, 2.4], desplazamientoTitulo: 0.12 } as const;
