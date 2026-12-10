/** Lista de servicios propios (E-49); incluye borradores del dueño. */
import { useCallback, useEffect, useState } from 'react';

import type { Servicio } from '@trekko/contracts';

import { describirError } from '../services/errores-prestador';
import {
  prestadorService,
  type ServicioPrestador,
} from '../services/prestador.service';
import {
  serviciosService,
  type ServicioServicios,
} from '../services/servicios.service';

export interface OpcionesUseServicios {
  servicio?: Pick<ServicioServicios, 'listarDePrestador'>;
  servicioPrestador?: Pick<ServicioPrestador, 'obtenerMio'>;
}

export interface EstadoUseServicios {
  servicios: Servicio[];
  cargando: boolean;
  error: string | null;
  sinPerfil: boolean;
  recargar: () => Promise<void>;
}

export function useServicios(
  opciones: OpcionesUseServicios = {},
): EstadoUseServicios {
  const servicio = opciones.servicio ?? serviciosService;
  const servicioPrestador = opciones.servicioPrestador ?? prestadorService;
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const prestador = await servicioPrestador.obtenerMio();
      if (prestador === null) {
        setSinPerfil(true);
        setServicios([]);
        setError(null);
        return;
      }
      setSinPerfil(false);
      setServicios(await servicio.listarDePrestador(prestador.id));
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

  return { servicios, cargando, error, sinPerfil, recargar };
}
