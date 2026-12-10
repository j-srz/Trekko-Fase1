/**
 * Fichas propias para los selectores de tarifas y fotos: lugares del negocio,
 * servicios y actividades. Reutiliza las reglas de `useNegocio`,
 * `useServicios` y `useActividades` sin duplicar sus pantallas.
 */
import { useCallback, useEffect, useState } from 'react';

import type { Servicio } from '@trekko/contracts';

import {
  actividadesService,
  type ServicioActividades,
} from '../services/actividades.service';
import { describirError } from '../services/errores-prestador';
import {
  negocioService,
  type ServicioNegocio,
} from '../services/negocio.service';
import {
  prestadorService,
  type ServicioPrestador,
} from '../services/prestador.service';
import {
  serviciosService,
  type ServicioServicios,
} from '../services/servicios.service';
import type { FichaPropia } from '../types';

export interface OpcionesUseFichasPropias {
  servicioPrestador?: Pick<ServicioPrestador, 'obtenerMio'>;
  servicioNegocio?: Pick<ServicioNegocio, 'listarMios' | 'listarLugares'>;
  servicioServicios?: Pick<ServicioServicios, 'listarDePrestador'>;
  servicioActividades?: Pick<ServicioActividades, 'listarPropias'>;
}

export interface EstadoUseFichasPropias {
  fichas: FichaPropia[];
  cargando: boolean;
  error: string | null;
  sinPerfil: boolean;
  recargar: () => Promise<void>;
}

export function useFichasPropias(
  opciones: OpcionesUseFichasPropias = {},
): EstadoUseFichasPropias {
  const servicioPrestador = opciones.servicioPrestador ?? prestadorService;
  const servicioNegocio = opciones.servicioNegocio ?? negocioService;
  const servicioServicios = opciones.servicioServicios ?? serviciosService;
  const servicioActividades =
    opciones.servicioActividades ?? actividadesService;
  const [fichas, setFichas] = useState<FichaPropia[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const prestador = await servicioPrestador.obtenerMio();
      if (prestador === null) {
        setSinPerfil(true);
        setFichas([]);
        setError(null);
        return;
      }
      setSinPerfil(false);

      const resultado: FichaPropia[] = [];
      const negocios = await servicioNegocio.listarMios();
      for (const negocio of negocios) {
        const lugares = await servicioNegocio.listarLugares(negocio.id);
        for (const lugar of lugares) {
          resultado.push({ id: lugar.id, nombre: lugar.nombre, tipo: 'lugar' });
        }
      }

      const servicios: Servicio[] =
        await servicioServicios.listarDePrestador(prestador.id);
      for (const servicio of servicios) {
        resultado.push({
          id: servicio.id,
          nombre: servicio.nombre,
          tipo: 'servicio',
        });
      }

      const actividades = await servicioActividades.listarPropias();
      for (const actividad of actividades) {
        resultado.push({
          id: actividad.id,
          nombre: actividad.nombre,
          tipo: 'actividad',
        });
      }

      setFichas(resultado);
      setError(null);
    } catch (fallo) {
      setError(describirError(fallo).mensaje);
    } finally {
      setCargando(false);
    }
  }, [
    servicioActividades,
    servicioNegocio,
    servicioPrestador,
    servicioServicios,
  ]);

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

  return { fichas, cargando, error, sinPerfil, recargar };
}
