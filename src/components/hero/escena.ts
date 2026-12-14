import {
  BufferAttribute, BufferGeometry, Color, InstancedMesh, LineBasicMaterial, LineSegments,
  Matrix4, MeshBasicMaterial, OctahedronGeometry, PerspectiveCamera, Scene, Group, WebGLRenderer,
} from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SECUENCIA } from '../../lib/hero/capacidad';
import { CAMARA, lingote, type Punto } from '../../lib/hero/lingote';

gsap.registerPlugin(ScrollTrigger);

export interface Montaje {
  contenedor: HTMLElement;
  poster: SVGElement;
  boton: HTMLButtonElement;
  titulo: HTMLElement[];
  seccion: HTMLElement;
}

const limitar = (n: number) => Math.min(1, Math.max(0, n));

/** Monta la escena sobre el póster y devuelve la limpieza. */
export function montarEscena({ contenedor, poster, boton, titulo, seccion }: Montaje): () => void {
  const { nodos, radios, aristas } = lingote();
  const total = nodos.length; // 330
  const estilo = getComputedStyle(seccion);
  const color = (nombre: string) => new Color(estilo.getPropertyValue(nombre).trim());
  const primario = color('--pf-marca-primary');
  const ambar = color('--pf-marca-accent');
  const brasa = color('--pf-marca-ember');
  const acero = color('--pf-muted');

  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const lienzo = renderer.domElement;
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.style.width = '100%';
  lienzo.style.height = '100%';
  contenedor.append(lienzo);

  const escena = new Scene();
  const camara = new PerspectiveCamera(CAMARA.fov, 4 / 3, 0.1, 50);
  camara.position.z = CAMARA.distancia;
  const grupo = new Group();
  escena.add(grupo);

  const geometriaNodo = new OctahedronGeometry(0.038);
  const materialNodo = new MeshBasicMaterial();
  const malla = new InstancedMesh(geometriaNodo, materialNodo, total);
  const posiciones = new Float32Array(aristas.length * 6);
  const geometriaAristas = new BufferGeometry();
  geometriaAristas.setAttribute('position', new BufferAttribute(posiciones, 3));
  const materialAristas = new LineBasicMaterial({ color: ambar.clone(), transparent: true, opacity: 0.001 });
  const lineas = new LineSegments(geometriaAristas, materialAristas);
  grupo.add(malla, lineas);

  // Posición de partida (mineral suelto), determinista.
  const ruido = (i: number) => { const s = Math.sin(i * 12.9898) * 43758.5453; return (s - Math.floor(s) - 0.5) * 3; };
  const origen: Punto[] = nodos.map(([x, y, z], i) => [x + ruido(i), y + ruido(i + total), z + ruido(i + 2 * total)]);

  const estado = { forja: 0, temple: 0, produccion: 0, rotacion: 0 };
  const matriz = new Matrix4();
  const tono = new Color();
  const actual: Punto[] = nodos.map(() => [0, 0, 0]);

  function dibujar() {
    for (let i = 0; i < total; i++) {
      const p = actual[i]!;
      for (let k = 0; k < 3; k++) p[k] = origen[i]![k]! + (nodos[i]![k]! - origen[i]![k]!) * estado.forja;
      malla.setMatrixAt(i, matriz.makeTranslation(p[0], p[1], p[2]));
      // El calor se retira del borde al núcleo y queda en el color del póster.
      const calor = limitar((1 - estado.temple * 1.5 - radios[i]! * 0.5) * 2) * estado.forja;
      tono.copy(radios[i]! < 0.55 ? ambar : primario).lerp(brasa, calor).lerp(acero, estado.produccion);
      malla.setColorAt(i, tono);
    }
    aristas.forEach(([a, b], n) => { posiciones.set(actual[a]!, n * 6); posiciones.set(actual[b]!, n * 6 + 3); });
    malla.instanceMatrix.needsUpdate = true;
    if (malla.instanceColor) malla.instanceColor.needsUpdate = true;
    geometriaAristas.attributes.position!.needsUpdate = true;
    materialAristas.opacity = Math.max(0.001, 0.35 * estado.forja);
    materialAristas.color.copy(ambar).lerp(acero, estado.produccion);
    grupo.rotation.set(CAMARA.inclinacion, CAMARA.giro + estado.rotacion + (estado.produccion * Math.PI) / 9, 0);
    renderer.render(escena, camara);
  }

  const redimensionar = () => {
    const { clientWidth: ancho, clientHeight: alto } = contenedor;
    if (!ancho || !alto) return;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
  };
  redimensionar();
  dibujar();
  const primerCuadro = requestAnimationFrame(() => { poster.style.visibility = 'hidden'; });

  // Línea de tiempo: el título solo se desplaza, nunca se oculta (es el LCP).
  const [forjaDesde, forjaHasta] = SECUENCIA.forja;
  const [templeDesde, templeHasta] = SECUENCIA.temple;
  const linea = gsap.timeline();
  linea.to(estado, { forja: 1, duration: forjaHasta - forjaDesde, ease: 'power2.inOut' }, forjaDesde);
  for (const parte of titulo) {
    const desplazamiento = parseFloat(getComputedStyle(parte).fontSize) * SECUENCIA.desplazamientoTitulo;
    linea.fromTo(parte, { y: -desplazamiento }, { y: 0, duration: forjaHasta - forjaDesde, ease: 'power2.out', immediateRender: false }, forjaDesde);
  }
  linea.to(estado, { temple: 1, duration: templeHasta - templeDesde }, templeDesde);
  const produccion = gsap.to(estado, {
    produccion: 1, ease: 'none',
    scrollTrigger: { trigger: seccion, start: 'top top', end: 'bottom top', scrub: true },
  });

  let girando = true;
  let enPantalla = true;
  let antes = 0;
  const cuadro = (ahora: number) => {
    const delta = antes ? Math.min(ahora - antes, 100) / 1000 : 0;
    antes = ahora;
    if (girando && linea.progress() === 1) estado.rotacion += delta * 0.08;
    dibujar();
  };
  const reanudarRender = () => {
    antes = 0;
    renderer.setAnimationLoop(enPantalla && !document.hidden ? cuadro : null);
  };

  const vista = new IntersectionObserver(([entrada]) => { enPantalla = entrada?.isIntersecting ?? false; reanudarRender(); });
  vista.observe(contenedor);
  const tamano = new ResizeObserver(redimensionar);
  tamano.observe(contenedor);
  document.addEventListener('visibilitychange', reanudarRender);

  const rotulo = boton.textContent ?? '';
  const alternar = () => {
    girando = !girando;
    boton.setAttribute('aria-pressed', String(!girando));
    boton.textContent = girando ? rotulo : boton.dataset.reanudar ?? rotulo;
  };
  boton.addEventListener('click', alternar);
  boton.hidden = false;

  let limpio = false;
  function limpiar() {
    if (limpio) return;
    limpio = true;
    cancelAnimationFrame(primerCuadro);
    renderer.setAnimationLoop(null);
    lienzo.removeEventListener('webglcontextlost', limpiar);
    document.removeEventListener('visibilitychange', reanudarRender);
    boton.removeEventListener('click', alternar);
    vista.disconnect();
    tamano.disconnect();
    linea.progress(1).kill();
    produccion.scrollTrigger?.kill();
    produccion.kill();
    malla.dispose();
    geometriaNodo.dispose();
    materialNodo.dispose();
    geometriaAristas.dispose();
    materialAristas.dispose();
    renderer.forceContextLoss();
    renderer.dispose();
    lienzo.remove();
    boton.hidden = true;
    poster.style.visibility = '';
  }
  lienzo.addEventListener('webglcontextlost', limpiar);
  reanudarRender();
  return limpiar;
}
