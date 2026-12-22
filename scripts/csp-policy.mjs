// Política que debe traer el <meta> de cada página. Función pura: devuelve la lista de fallos.
const EXACTAS={
  'default-src':"'self'",
  'img-src':"'self' data:",
  'font-src':"'self'",
  'connect-src':"'self'",
  'media-src':"'self'",
  'object-src':"'none'",
  'base-uri':"'self'",
  'form-action':"'self'",
};
// Astro calcula los hashes en cada build: se exige su forma, no su valor.
const CON_HASHES=['script-src','style-src'];
const FUENTE=/^('self'|'sha256-[A-Za-z0-9+/]{43}=')$/;

export function fallosDePolitica(content) {
  const fallos=[];
  const vistas=new Map();
  for (const trozo of (content??'').split(';')) {
    const [nombre,...fuentes]=trozo.trim().split(/\s+/);
    if (!nombre) continue;
    // El navegador solo obedece la primera; una repetida o una de más (p. ej. script-src-elem) se rechaza.
    if (vistas.has(nombre)) fallos.push(`directiva repetida: ${nombre}`);
    else if (!(nombre in EXACTAS) && !CON_HASHES.includes(nombre)) fallos.push(`directiva no esperada: ${nombre}`);
    vistas.set(nombre,fuentes);
  }
  for (const [nombre,esperado] of Object.entries(EXACTAS)) {
    const real=vistas.get(nombre)?.join(' ');
    if (real!==esperado) fallos.push(`${nombre}: se esperaba "${esperado}" y hay "${real??'nada'}"`);
  }
  for (const nombre of CON_HASHES) {
    const fuentes=vistas.get(nombre)??[];
    if (fuentes.length===0) fallos.push(`${nombre}: ausente o vacía`);
    for (const f of fuentes) if (!FUENTE.test(f)) fallos.push(`${nombre}: fuente no admitida ${f}`);
  }
  return fallos;
}
