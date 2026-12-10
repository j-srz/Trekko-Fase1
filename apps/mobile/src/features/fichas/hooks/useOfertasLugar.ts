/**
 * Servicios y actividades publicados dentro de un lugar (E-49/E-50).
 *
 * Se usa en la ficha del POI y en la ficha de un lugar. Con `lugarId` vacío no
 * llama a la API (permite invocar el hook sin condicionarlo).
 */
import { useCallback, useEffect, useState } from 'react';

import {
  describirErrorFicha,
  esErrorDeRed,
} from '../services/errores-fichas';
import { fichasService, type ServicioFichas } from '../services/fichas.service';
import type { OfertaLugar } from '../types';

export interface OpcionesUseOfertasLugar {
  servicio?: ServicioFichas;
}

export interface EstadoUseOfertasLugar {
  ofertas: OfertaLugar[];
  cargando: boolean;
  error: string | null;
  sinRed: boolean;
  recargar: () => Promise<void>;
}

export function useOfertasLugar(
  lugarId: string,
  opciones: OpcionesUseOfertasLugar = {},
): EstadoUseOfertasLugar {
  const servicio = opciones.servicio ?? fichasService;
  const [ofertas, setOfertas] = useState<OfertaLugar[]>([]);
  const [cargando, setCargando] = useState(lugarId.length > 0);
  const [error, setError] = useState<string | null>(null);
  const [sinRed, setSinRed] = useState(false);

  const cargar = useCallback(async () => {
    if (lugarId.length === 0) {
      setOfertas([]);
      setCargando(false);
      return;
    }
    try {
      const lista = await servicio.listarOfertasLugar(lugarId);
      setOfertas(lista);
      setError(null);
      setSinRed(false);
    } catch (fallo) {
      setOfertas([]);
      if (esErrorDeRed(fallo)) {
        setSinRed(true);
      } else {
        setError(describirErrorFicha(fallo).mensaje);
      }
    } finally {
      setCargando(false);
    }
  }, [lugarId, servicio]);

  useEffect(() => {
    const tarea = setTimeout(() => {
      void cargar();
    }, 0);
    return () => clearTimeout(tarea);
  }, [cargar]);

  const recargar = useCallback(async () => {
    setCargando(lugarId.length > 0);
    setError(null);
    await cargar();
  }, [cargar, lugarId.length]);

  return { ofertas, cargando, error, sinRed, recargar };
}
