/**
 * Filtrado local del directorio (FRONT-04 tarea 2). Es lógica pura para poder
 * probar combinaciones sin montar la pantalla ni WatermelonDB.
 */
import type { FiltrosPoi, PoiVista } from './types';

/** Minúsculas y sin acentos: "Café" y "cafe" encuentran lo mismo. */
export function normalizarTexto(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function coincideBusqueda(poi: PoiVista, consulta: string): boolean {
  if (consulta.length === 0) {
    return true;
  }
  return (
    normalizarTexto(poi.nombre).includes(consulta) ||
    normalizarTexto(poi.descripcion ?? '').includes(consulta)
  );
}

function coincideTiempo(poi: PoiVista, tiempoMaxMin: number | null): boolean {
  if (tiempoMaxMin === null) {
    return true;
  }
  // La duración solo existe tras cachear la ficha (E-09); sin dato no se puede
  // afirmar que el lugar quepa en el tiempo disponible.
  return poi.duracionVisitaMin !== null && poi.duracionVisitaMin <= tiempoMaxMin;
}

/**
 * Aplica búsqueda, categorías (multi), costo máximo, municipio y tiempo
 * disponible. Los destacados se ordenan primero y luego por nombre.
 */
export function filtrarPois(pois: readonly PoiVista[], filtros: FiltrosPoi): PoiVista[] {
  const consulta = normalizarTexto(filtros.q);
  const categorias = new Set(filtros.categorias);

  return pois
    .filter((poi) => {
      if (!coincideBusqueda(poi, consulta)) {
        return false;
      }
      if (categorias.size > 0 && !categorias.has(poi.categoria.slug)) {
        return false;
      }
      if (filtros.costoMax !== null && poi.costoPromedio > filtros.costoMax) {
        return false;
      }
      if (filtros.municipioId !== null && poi.municipioId !== filtros.municipioId) {
        return false;
      }
      if (filtros.tipo !== 'todos' && poi.tipo !== filtros.tipo) {
        return false;
      }
      return coincideTiempo(poi, filtros.tiempoMaxMin);
    })
    .sort((a, b) => {
      if (a.destacado !== b.destacado) {
        return a.destacado ? -1 : 1;
      }
      return normalizarTexto(a.nombre).localeCompare(normalizarTexto(b.nombre));
    });
}

export function hayFiltros(filtros: FiltrosPoi): boolean {
  return (
    normalizarTexto(filtros.q).length > 0 ||
    filtros.categorias.length > 0 ||
    filtros.costoMax !== null ||
    filtros.municipioId !== null ||
    filtros.tiempoMaxMin !== null ||
    filtros.tipo !== 'todos'
  );
}

/** Número de facetas activas (la búsqueda no cuenta como faceta). */
export function contarFiltros(filtros: FiltrosPoi): number {
  return (
    filtros.categorias.length +
    (filtros.costoMax !== null ? 1 : 0) +
    (filtros.municipioId !== null ? 1 : 0) +
    (filtros.tiempoMaxMin !== null ? 1 : 0) +
    (filtros.tipo !== 'todos' ? 1 : 0)
  );
}
