/**
 * Alternativas para un horario libre de la edición de paradas (UI-01,
 * Edición 03–04). Lee el catálogo LOCAL: no hay endpoint de sugerencias para
 * una sola parada, pero la caché del directorio ya tiene lo necesario
 * (nombre, categoría, duración y descripción).
 */
import { useEffect, useMemo, useState } from 'react';

import { t } from '@/core/i18n/es';
import { textoDuracion } from '@/features/catalogo/formato';
import {
  catalogoService,
  type ServicioCatalogo,
} from '@/features/catalogo/services/catalogo.service';
import type { PoiVista } from '@/features/catalogo/types';

import type { SugerenciaParada } from '../types';

/** Máximo de alternativas que muestra la pantalla (diseño Edición 04). */
const MAX_SUGERENCIAS = 3;

export interface OpcionesUseSugerenciasParada {
  /** Solo para pruebas: sustituye al servicio real. */
  servicio?: ServicioCatalogo;
  municipioId: number | null;
  /** POIs que ya forman parte del itinerario. */
  excluirIds: string[];
}

export interface EstadoUseSugerenciasParada {
  sugerencias: SugerenciaParada[];
  cargando: boolean;
}

function aSugerencia(poi: PoiVista, indice: number): SugerenciaParada {
  const descripcion = poi.descripcion?.trim() ?? '';
  const detalle =
    poi.duracionVisitaMin === null
      ? poi.categoria.nombre
      : `${poi.categoria.nombre} · ${textoDuracion(poi.duracionVisitaMin)}`;

  return {
    poiId: poi.id,
    nombre: poi.nombre,
    detalle,
    descripcion:
      descripcion.length > 0
        ? descripcion
        : t('itinerarios.edicion.sinDescripcionSugerencia'),
    recomendada: indice === 0,
  };
}

/** Ordena destacados y mejor puntuados primero (datos reales del catálogo). */
function ordenar(a: PoiVista, b: PoiVista): number {
  if (a.destacado !== b.destacado) {
    return a.destacado ? -1 : 1;
  }
  return (b.puntuacionVisible ?? 0) - (a.puntuacionVisible ?? 0);
}

export function useSugerenciasParada(
  opciones: OpcionesUseSugerenciasParada,
): EstadoUseSugerenciasParada {
  const servicio = opciones.servicio ?? catalogoService;
  const { municipioId, excluirIds } = opciones;
  const [pois, setPois] = useState<PoiVista[]>([]);
  const [cargando, setCargando] = useState(true);

  // Suscripción a la caché local; se difiere un tick para no encadenar
  // renders durante el montaje (misma pauta que el resto de hooks).
  useEffect(() => {
    let activo = true;
    let cancelar = (): void => undefined;

    const tarea = setTimeout(() => {
      try {
        cancelar = servicio.observarPois((lista) => {
          if (!activo) {
            return;
          }
          setPois(lista);
          setCargando(false);
        });
      } catch {
        if (activo) {
          setCargando(false);
        }
      }
    }, 0);

    return () => {
      activo = false;
      clearTimeout(tarea);
      cancelar();
    };
  }, [servicio]);

  const sugerencias = useMemo(() => {
    const excluidos = new Set(excluirIds);
    return pois
      .filter(
        (poi) =>
          !excluidos.has(poi.id) &&
          // Sin duración no se puede prometer que quepa en el hueco.
          poi.duracionVisitaMin !== null &&
          (municipioId === null || poi.municipioId === municipioId),
      )
      .sort(ordenar)
      .slice(0, MAX_SUGERENCIAS)
      .map(aSugerencia);
  }, [excluirIds, municipioId, pois]);

  return { sugerencias, cargando };
}
