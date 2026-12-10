/** Lista de actividades propias (E-50). */
import { useCallback, useEffect, useState } from 'react';

import type { Actividad } from '@trekko/contracts';

import { describirError } from '../services/errores-prestador';
import {
  actividadesService,
  type ServicioActividades,
} from '../services/actividades.service';
import {
  prestadorService,
  type ServicioPrestador,
} from '../services/prestador.service';

export interface OpcionesUseActividades {
  servicio?: Pick<ServicioActividades, 'listarPropias'>;
  servicioPrestador?: Pick<ServicioPrestador, 'obtenerMio'>;
}

export interface EstadoUseActividades {
  actividades: Actividad[];
  cargando: boolean;
  error: string | null;
  sinPerfil: boolean;
  recargar: () => Promise<void>;
}

export function useActividades(
  opciones: OpcionesUseActividades = {},
): EstadoUseActividades {
  const servicio = opciones.servicio ?? actividadesService;
  const servicioPrestador = opciones.servicioPrestador ?? prestadorService;
  const [actividades, setActividades] = useState<Actividad[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const prestador = await servicioPrestador.obtenerMio();
      if (prestador === null) {
        setSinPerfil(true);
        setActividades([]);
        setError(null);
        return;
      }
      setSinPerfil(false);
      setActividades(await servicio.listarPropias());
      setError(null);
    } catch (fallo) {
      setError(describirError(fallo).mensaje);
    } finally {
      setCargando(false);
    }
  }, [servicio, servicioPrestador]);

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

  return { actividades, cargando, error, sinPerfil, recargar };
}
