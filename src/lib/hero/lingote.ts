/** Geometría del lingote: la comparten el póster SVG y la escena, para que coincidan. */
export type Punto = [number, number, number];

const [NX, NY, NZ] = [11, 5, 6]; // 330 nodos

export const CAMARA = { fov: 35, distancia: 7, inclinacion: 0.5, giro: -0.55 } as const;

export function lingote(): { nodos: Punto[]; radios: number[]; aristas: Array<[number, number]> } {
  const nodos: Punto[] = [];
  const radios: number[] = []; // 0 = núcleo, 1 = borde
  const aristas: Array<[number, number]> = [];
  const indice = (x: number, y: number, z: number) => (x * NY + y) * NZ + z;
  for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) for (let z = 0; z < NZ; z++) {
    const [u, v, w] = [x / (NX - 1) - 0.5, y / (NY - 1) - 0.5, z / (NZ - 1) - 0.5];
    const estrecho = 1 - 0.28 * (v + 0.5); // más angosto arriba
    nodos.push([u * 4 * estrecho, v * 1.1, w * 1.8 * estrecho]);
    radios.push(Math.min(1, Math.hypot(u, v, w) / 0.7));
    // Aristas solo en la superficie: una dirección se traza si el nodo está en una cara paralela a ella.
    const borde = [x === 0 || x === NX - 1, y === 0 || y === NY - 1, z === 0 || z === NZ - 1];
    const a = indice(x, y, z);
    if (x < NX - 1 && (borde[1] || borde[2])) aristas.push([a, indice(x + 1, y, z)]);
    if (y < NY - 1 && (borde[0] || borde[2])) aristas.push([a, indice(x, y + 1, z)]);
    if (z < NZ - 1 && (borde[0] || borde[1])) aristas.push([a, indice(x, y, z + 1)]);
  }
  return { nodos, radios, aristas };
}

/** Misma proyección que la cámara de la escena (rotación Y, luego X) sobre un lienzo 400×300. */
export function proyectar([x, y, z]: Punto): [number, number] {
  const [cg, sg] = [Math.cos(CAMARA.giro), Math.sin(CAMARA.giro)];
  const [ci, si] = [Math.cos(CAMARA.inclinacion), Math.sin(CAMARA.inclinacion)];
  const x1 = x * cg + z * sg;
  const z1 = -x * sg + z * cg;
  const y2 = y * ci - z1 * si;
  const z2 = y * si + z1 * ci;
  const escala = 150 / Math.tan((CAMARA.fov * Math.PI) / 360) / (CAMARA.distancia - z2);
  return [200 + x1 * escala, 150 - y2 * escala];
}
