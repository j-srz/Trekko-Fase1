/**
 * Perfil público del prestador y sus servicios publicados (E-56).
 * Sin caché local: si no hay red se muestra un estado explícito.
 */
import { useCallback, useEffect, useState } from 'react';

import type { PrestadorDetalle } from '@trekko/contracts';

import {
  describirErrorFicha,
  esErrorDeRed,
  esNoEncontrado,
} from '../services/errores-fichas';
import { fichasService, type ServicioFichas } from '../services/fichas.service';

export interface OpcionesUsePrestadorPublico {
  servicio?: ServicioFichas;
}

export interface EstadoUsePrestadorPublico {
  prestador: PrestadorDetalle | null;
  cargando: boolean;
  error: string | null;
  sinRed: boolean;
  noEncontrado: boolean;
  recargar: () => Promise<void>;
}

export function usePrestadorPublico(
  prestadorId: string,
  opciones: OpcionesUsePrestadorPublico = {},
): EstadoUsePrestadorPublico {
  const servicio = opciones.servicio ?? fichasService;
  const [prestador, setPrestador] = useState<PrestadorDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sinRed, setSinRed] = useState(false);
  const [noEncontrado, setNoEncontrado] = useState(false);

  const cargar = useCallback(async () => {
    if (prestadorId.length === 0) {
      setNoEncontrado(true);
      setCargando(false);
      return;
    }
    try {
      const detalle = await servicio.obtenerPrestador(prestadorId);
      setPrestador(detalle);
      setNoEncontrado(detalle === null);
      setError(null);
    } catch (fallo) {
      if (esErrorDeRed(fallo)) {
        setSinRed(true);
        setError(describirErrorFicha(fallo).mensaje);
      } else if (esNoEncontrado(fallo)) {
        setNoEncontrado(true);
      } else {
        setError(describirErrorFicha(fallo).mensaje);
      }
    } finally {
      setCargando(false);
    }
  }, [prestadorId, servicio]);

  useEffect(() => {
    const tarea = setTimeout(() => {
      void cargar();
    }, 0);
    return () => clearTimeout(tarea);
  }, [cargar]);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    setSinRed(false);
    await cargar();
  }, [cargar]);

  return { prestador, cargando, error, sinRed, noEncontrado, recargar };
}
