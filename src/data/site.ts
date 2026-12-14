export const SITE = {
  name: 'César Bugueño',
  url: 'https://cesarbugueno.dev',
  github: 'https://github.com/buguenocesar92',
  // TODO(user): URL pública auténtica; no inventar enlace.
  linkedin: null,
  // TODO(user): autorizar y publicar los dos PDF antes de habilitar enlaces.
  cv: { en: null, es: null },
  // TODO(user): imagen OG PNG. Se conserva el SVG existente hasta entonces.
  ogImage: '/og.svg',
  hefesto: 'https://hefesto-studio.cl/',
  // Contacto público: el sitio de Hefesto hasta que César publique correo (TODO(user)).
  contacto: 'https://hefesto-studio.cl/',
  // TODO(user): marcar publicado: true cuando el dominio resuelva y esté en producción.
  nextIa: { url: 'https://next-ia.cl/', publicado: false as boolean },
  nextIaSitios: { url: 'https://sitios.next-ia.cl/', publicado: false as boolean },
} as const;
