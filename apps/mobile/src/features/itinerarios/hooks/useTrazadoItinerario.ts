/**
 * Coordenadas locales del itinerario para dibujar su trazo (OLA-3-B3 móvil).
 *
 * Solo consulta la caché de POIs a través de `ItinerariosService`; no hace
 * peticiones. El detalle guardado se dibuja sin red con las polyline de
 * `propuesta_json` o, si faltan, con la línea recta entre paradas.
 */
import { useEffect, useMemo, useState } from 'react';

import { itinerariosService, type ServicioItinerarios } from '../services/itinerarios.service';
import type { CoordenadaPoi } from '../services/polyline';
import type { ItinerarioVista } from '../types';

export interface OpcionesUseTrazadoItinerario {
  /** Solo para pruebas: sustituye el servicio real. */
  servicio?: ServicioItinerarios;
}

export type CoordenadasItinerario = Record<string, CoordenadaPoi>;

export function useTrazadoItinerario(
  itinerario: ItinerarioVista | null,
  opciones: OpcionesUseTrazadoItinerario = {},
): CoordenadasItinerario {
  const servicio = opciones.servicio ?? itinerariosService;
  const [coordenadas, setCoordenadas] = useState<CoordenadasItinerario>({});
  const ids = useMemo(() => {
    if (itinerario === null) {
      return [];
    }
    return [
      ...new Set(
        itinerario.propuesta.dias.flatMap((dia) =>
          dia.paradas.map((parada) => parada.poiId),
        ),
      ),
    ];
  }, [itinerario]);

  useEffect(() => {
    let activo = true;
    if (ids.length === 0) {
      return () => {
        activo = false;
      };
    }

    void servicio
      .coordenadasPois(ids)
      .then((resultado) => {
        if (activo) {
          setCoordenadas(resultado);
        }
      })
      .catch(() => {
        if (activo) {
          setCoordenadas({});
        }
      });

    return () => {
      activo = false;
    };
  }, [ids, servicio]);

  return coordenadas;
}
