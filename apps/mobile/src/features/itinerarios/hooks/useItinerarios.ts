/**
 * Lista y detalle de "Mis itinerarios" (FRONT-06 tarea 5).
 *
 * La UI lee siempre de la caché local (suscriptor de WatermelonDB) y el estado
 * de sincronización se actualiza cuando `POST /sync` responde.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '@/core/i18n/es';

import { esErrorDeRed, mensajeErrorItinerarios } from '../services/errores-itinerarios';
import {
  itinerariosService,
  type ServicioItinerarios,
} from '../services/itinerarios.service';
import type { ItinerarioVista } from '../types';

export interface OpcionesUseItinerarios {
  servicio?: ServicioItinerarios;
  conectado?: boolean | null;
}

export interface EstadoUseItinerarios {
  itinerarios: ItinerarioVista[];
  cargando: boolean;
  sincronizando: boolean;
  error: string | null;
  eliminandoId: string | null;
  eliminar: (id: string) => Promise<boolean>;
  recargar: () => Promise<void>;
}

export function useItinerarios(
  opciones: OpcionesUseItinerarios = {},
): EstadoUseItinerarios {
  const servicio = opciones.servicio ?? itinerariosService;
  const conectado = opciones.conectado;
  const [itinerarios, setItinerarios] = useState<ItinerarioVista[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  // El estado deshabilita el botón en el siguiente render; el ref cubre el
  // intervalo entre dos toques rápidos.
  const eliminando = useRef(false);

  useEffect(() => {
    let activo = true;
    let cancelar = (): void => undefined;

    const tarea = setTimeout(() => {
      try {
        cancelar = servicio.observarItinerarios((lista) => {
          if (!activo) {
            return;
          }
          setItinerarios(lista);
          setCargando(false);
          setError(null);
        });
      } catch {
        if (activo) {
          setError(t('comun.errorDetalle'));
          setCargando(false);
        }
      }
    }, 0);

    return () => {
      activo = false;
      clearTimeout(tarea);
      cancelar();
    };
  }, [intento, servicio]);

  const recargar = useCallback(async () => {
    // Re-suscribe por si el error vino de la lectura local (no de la red).
    setIntento((actual) => actual + 1);
    if (conectado === false) {
      return;
    }
    setSincronizando(true);
    try {
      await servicio.sincronizar();
      setError(null);
    } catch (fallo) {
      if (!esErrorDeRed(fallo)) {
        setError(mensajeErrorItinerarios(fallo));
      }
    } finally {
      setSincronizando(false);
    }
  }, [conectado, servicio]);

  useEffect(() => {
    if (conectado !== true) {
      return;
    }
    const tarea = setTimeout(() => {
      void recargar();
    }, 0);
    return () => clearTimeout(tarea);
  }, [conectado, recargar]);

  const eliminar = useCallback(
    async (id: string): Promise<boolean> => {
      if (eliminando.current) {
        return false;
      }

      eliminando.current = true;
      setEliminandoId(id);
      setError(null);
      try {
        await servicio.eliminarItinerario(id, conectado ?? null);
        return true;
      } catch (fallo) {
        setError(mensajeErrorItinerarios(fallo));
        return false;
      } finally {
        eliminando.current = false;
        setEliminandoId(null);
      }
    },
    [conectado, servicio],
  );

  return {
    itinerarios,
    cargando,
    sincronizando,
    error,
    eliminandoId,
    eliminar,
    recargar,
  };
}

export interface OpcionesUseItinerarioDetalle extends OpcionesUseItinerarios {
  id: string;
}

export interface EstadoUseItinerarioDetalle {
  itinerario: ItinerarioVista | null;
  cargando: boolean;
  error: string | null;
  eliminando: boolean;
  eliminar: () => Promise<boolean>;
  recargar: () => void;
}

/** Detalle observable: refleja el cambio a `ok`/`rechazada` tras un sync. */
export function useItinerarioDetalle(
  opciones: OpcionesUseItinerarioDetalle,
): EstadoUseItinerarioDetalle {
  const servicio = opciones.servicio ?? itinerariosService;
  const conectado = opciones.conectado;
  const { id } = opciones;
  const [itinerario, setItinerario] = useState<ItinerarioVista | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [intento, setIntento] = useState(0);
  const enCurso = useRef(false);

  useEffect(() => {
    let activo = true;
    let cancelar = (): void => undefined;

    const tarea = setTimeout(() => {
      if (id.length === 0) {
        setCargando(false);
        return;
      }
      try {
        cancelar = servicio.observarItinerarios((lista) => {
          if (!activo) {
            return;
          }
          setItinerario(lista.find((item) => item.id === id) ?? null);
          setCargando(false);
          setError(null);
        });
      } catch {
        if (activo) {
          setError(t('comun.errorDetalle'));
          setCargando(false);
        }
      }
    }, 0);

    return () => {
      activo = false;
      clearTimeout(tarea);
      cancelar();
    };
  }, [id, intento, servicio]);

  const recargar = useCallback(() => {
    setError(null);
    setCargando(true);
    setIntento((actual) => actual + 1);
  }, []);

  const eliminar = useCallback(async (): Promise<boolean> => {
    if (itinerario === null || enCurso.current) {
      return false;
    }
    enCurso.current = true;
    setEliminando(true);
    setError(null);
    try {
      await servicio.eliminarItinerario(itinerario.id, conectado ?? null);
      return true;
    } catch (fallo) {
      setError(mensajeErrorItinerarios(fallo));
      return false;
    } finally {
      enCurso.current = false;
      setEliminando(false);
    }
  }, [conectado, itinerario, servicio]);

  return { itinerario, cargando, error, eliminando, eliminar, recargar };
}
