/**
 * Guardado de itinerarios (FRONT-06 tarea 4). El servicio guarda siempre en
 * local y encola el guardado; con red dispara el sync inmediato.
 */
import { useCallback, useRef, useState } from 'react';

import { useConectividad } from '@/core/conectividad/use-conectividad';

import { mensajeErrorItinerarios } from '../services/errores-itinerarios';
import {
  itinerariosService,
  type ServicioItinerarios,
} from '../services/itinerarios.service';
import type { ItinerarioVista } from '../types';

export interface OpcionesUseGuardarItinerario {
  servicio?: ServicioItinerarios;
  conectado?: boolean | null;
}

export interface EstadoUseGuardarItinerario {
  guardando: boolean;
  error: string | null;
  guardar: (
    propuesta: Parameters<ServicioItinerarios['guardar']>[0],
    titulo?: string,
  ) => Promise<ItinerarioVista | null>;
  limpiarError: () => void;
}

export function useGuardarItinerario(
  opciones: OpcionesUseGuardarItinerario = {},
): EstadoUseGuardarItinerario {
  const servicio = opciones.servicio ?? itinerariosService;
  const red = useConectividad();
  const conectado = opciones.conectado !== undefined ? opciones.conectado : red.conectado;
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Dos toques rápidos en «Guardar» no deben crear dos itinerarios distintos.
  const enCurso = useRef(false);

  const guardar = useCallback(
    async (
      propuesta: Parameters<ServicioItinerarios['guardar']>[0],
      titulo?: string,
    ): Promise<ItinerarioVista | null> => {
      if (enCurso.current) {
        return null;
      }

      enCurso.current = true;
      setGuardando(true);
      setError(null);
      try {
        return await servicio.guardar(propuesta, titulo, conectado);
      } catch (fallo) {
        setError(mensajeErrorItinerarios(fallo));
        return null;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [conectado, servicio],
  );

  const limpiarError = useCallback(() => {
    setError(null);
  }, []);

  return { guardando, error, guardar, limpiarError };
}
