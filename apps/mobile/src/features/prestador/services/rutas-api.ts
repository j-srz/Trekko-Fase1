/** Rutas del API que consume el panel del prestador (contratos E-47…E-54). */
export const RUTAS_API_PRESTADOR = {
  prestadores: '/prestadores',
  prestadorMio: '/prestadores/mio',
  negocios: '/negocios',
  negociosMios: '/negocios/mio',
  servicios: '/servicios',
  actividades: '/actividades',
  media: '/media',
  fichas: '/fichas',
} as const;

export function rutaNegocio(id: string): string {
  return `${RUTAS_API_PRESTADOR.negocios}/${encodeURIComponent(id)}`;
}

export function rutaLugaresDeNegocio(id: string): string {
  return `${rutaNegocio(id)}/lugares`;
}

export function rutaLugar(id: string): string {
  return `/lugares/${encodeURIComponent(id)}`;
}

export function rutaServicio(id: string): string {
  return `${RUTAS_API_PRESTADOR.servicios}/${encodeURIComponent(id)}`;
}

export function rutaActividad(id: string): string {
  return `${RUTAS_API_PRESTADOR.actividades}/${encodeURIComponent(id)}`;
}

export function rutaTarifasDeFicha(id: string): string {
  return `${RUTAS_API_PRESTADOR.fichas}/${encodeURIComponent(id)}/tarifas`;
}

export function rutaTarifa(id: string): string {
  return `/tarifas/${encodeURIComponent(id)}`;
}

export function rutaFicha(id: string): string {
  return `${RUTAS_API_PRESTADOR.fichas}/${encodeURIComponent(id)}`;
}

/** `GET /servicios` con el filtro del prestador y el máximo de página. */
export function rutaServiciosDePrestador(prestadorId: string): string {
  return `${RUTAS_API_PRESTADOR.servicios}?prestadorId=${encodeURIComponent(prestadorId)}&limit=50`;
}

/** `GET /actividades` con el máximo de página. */
export const RUTA_ACTIVIDADES_PAGINA = `${RUTAS_API_PRESTADOR.actividades}?limit=50`;
