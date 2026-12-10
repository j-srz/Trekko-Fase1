/**
 * Reseñas públicas de una ficha (E-31). Incluye las semilla; la UI las marca
 * como «Ejemplo». Si no hay red se conserva la lista vacía y se avisa.
 */
import { useCallback, useEffect, useState } from 'react';

import type { ResenaFicha } from '@trekko/contracts';

import {
  describirErrorFicha,
  esErrorDeRed,
} from '../services/errores-fichas';
import { fichasService, type ServicioFichas } from '../services/fichas.service';

export interface OpcionesUseResenas {
  servicio?: ServicioFichas;
}

export interface EstadoUseResenas {
  resenas: ResenaFicha[];
  cargando: boolean;
  error: string | null;
  sinRed: boolean;
  recargar: () => Promise<void>;
}

export function useResenas(
  fichaId: string,
  opciones: OpcionesUseResenas = {},
): EstadoUseResenas {
  const servicio = opciones.servicio ?? fichasService;
  const [resenas, setResenas] = useState<ResenaFicha[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sinRed, setSinRed] = useState(false);

  const cargar = useCallback(async () => {
    if (fichaId.length === 0) {
      setCargando(false);
      return;
    }
    try {
      const lista = await servicio.listarResenas(fichaId);
      setResenas(lista);
      setError(null);
      setSinRed(false);
    } catch (fallo) {
      setResenas([]);
      if (esErrorDeRed(fallo)) {
        setSinRed(true);
      } else {
        setError(describirErrorFicha(fallo).mensaje);
      }
    } finally {
      setCargando(false);
    }
  }, [fichaId, servicio]);

  useEffect(() => {
    const tarea = setTimeout(() => {
      void cargar();
    }, 0);
    return () => clearTimeout(tarea);
  }, [cargar]);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    await cargar();
  }, [cargar]);

  return { resenas, cargando, error, sinRed, recargar };
}
