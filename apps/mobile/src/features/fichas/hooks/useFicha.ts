/**
 * Detalle de una ficha pública (servicio/actividad/evento/lugar).
 *
 * Carga en paralelo tarifas, duración observada y perfil del prestador. Un
 * fallo parcial no oculta la ficha: cada sección queda vacía y, si el error es
 * de red, se marca `sinRed` para mostrar el aviso. No hay caché nueva.
 */
import { useCallback, useEffect, useState } from 'react';

import type { DuracionObservada, PrestadorDetalle, Tarifa } from '@trekko/contracts';

import {
  describirErrorFicha,
  esErrorDeRed,
  esNoEncontrado,
} from '../services/errores-fichas';
import { fichasService, type ServicioFichas } from '../services/fichas.service';
import type { FichaVista } from '../types';

export interface OpcionesUseFicha {
  /** Solo para pruebas: sustituye al servicio real. */
  servicio?: ServicioFichas;
}

export interface EstadoUseFicha {
  ficha: FichaVista | null;
  tarifas: Tarifa[];
  duracion: DuracionObservada | null;
  prestador: PrestadorDetalle | null;
  cargando: boolean;
  error: string | null;
  sinRed: boolean;
  noEncontrada: boolean;
  recargar: () => Promise<void>;
}

export function useFicha(
  id: string,
  opciones: OpcionesUseFicha = {},
): EstadoUseFicha {
  const servicio = opciones.servicio ?? fichasService;
  const [ficha, setFicha] = useState<FichaVista | null>(null);
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [duracion, setDuracion] = useState<DuracionObservada | null>(null);
  const [prestador, setPrestador] = useState<PrestadorDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sinRed, setSinRed] = useState(false);
  const [noEncontrada, setNoEncontrada] = useState(false);

  const cargar = useCallback(async () => {
    if (id.length === 0) {
      setNoEncontrada(true);
      setCargando(false);
      return;
    }

    try {
      const detalle = await servicio.obtener(id);
      if (detalle === null) {
        setFicha(null);
        setTarifas([]);
        setDuracion(null);
        setPrestador(null);
        setNoEncontrada(true);
        setError(null);
        return;
      }

      setFicha(detalle);
      setNoEncontrada(false);
      setError(null);

      const [tarifasCargadas, duracionCargada] = await Promise.allSettled([
        servicio.listarTarifas(id),
        servicio.obtenerDuracion(id),
      ]);

      if (tarifasCargadas.status === 'fulfilled') {
        setTarifas(tarifasCargadas.value);
      } else {
        setTarifas([]);
        if (esErrorDeRed(tarifasCargadas.reason)) {
          setSinRed(true);
        }
      }

      if (duracionCargada.status === 'fulfilled') {
        setDuracion(duracionCargada.value);
      } else {
        setDuracion(null);
        if (esErrorDeRed(duracionCargada.reason)) {
          setSinRed(true);
        }
      }

      if (detalle.prestadorId !== null) {
        try {
          setPrestador(await servicio.obtenerPrestador(detalle.prestadorId));
        } catch (fallo) {
          setPrestador(null);
          if (esErrorDeRed(fallo)) {
            setSinRed(true);
          }
        }
      } else {
        setPrestador(null);
      }
    } catch (fallo) {
      if (esErrorDeRed(fallo)) {
        setSinRed(true);
        setError(describirErrorFicha(fallo).mensaje);
      } else if (esNoEncontrado(fallo)) {
        setNoEncontrada(true);
        setError(null);
      } else {
        setError(describirErrorFicha(fallo).mensaje);
      }
    } finally {
      setCargando(false);
    }
  }, [id, servicio]);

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

  return {
    ficha,
    tarifas,
    duracion,
    prestador,
    cargando,
    error,
    sinRed,
    noEncontrada,
    recargar,
  };
}
