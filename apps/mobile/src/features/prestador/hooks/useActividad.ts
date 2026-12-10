/** Alta/edición de una actividad (E-50). Resuelve lugares y servicios propios. */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Actividad, Lugar, Servicio } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import {
  actividadesService,
  type DatosActividadForm,
  type ErroresActividad,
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

const MENSAJES: Partial<Record<keyof ErroresActividad, string>> = {
  nombre: t('prestador.actividad.errorNombre'),
  origen: t('prestador.actividad.errorOrigen'),
  duracionMin: t('prestador.errores.datosInvalidos'),
  duracionMax: t('prestador.errores.datosInvalidos'),
  edadMin: t('prestador.errores.datosInvalidos'),
  costo: t('prestador.errores.datosInvalidos'),
};

export interface OpcionesUseActividad {
  servicio?: ServicioActividades;
  servicioPrestador?: Pick<ServicioPrestador, 'obtenerMio'>;
  servicioNegocio?: Pick<ServicioNegocio, 'listarMios' | 'listarLugares'>;
  servicioServicios?: Pick<ServicioServicios, 'listarDePrestador'>;
  actividadId?: string;
}

export interface EstadoUseActividad {
  actividad: Actividad | null;
  lugares: Lugar[];
  servicios: Servicio[];
  cargando: boolean;
  errorCarga: string | null;
  sinPerfil: boolean;
  noEncontrado: boolean;
  guardando: boolean;
  eliminando: boolean;
  errorGuardar: string | null;
  errores: ErroresActividad;
  guardar: (datos: DatosActividadForm) => Promise<boolean>;
  eliminar: () => Promise<boolean>;
  recargar: () => Promise<void>;
}

export function useActividad(
  opciones: OpcionesUseActividad = {},
): EstadoUseActividad {
  const servicio = opciones.servicio ?? actividadesService;
  const servicioPrestador = opciones.servicioPrestador ?? prestadorService;
  const servicioNegocio = opciones.servicioNegocio ?? negocioService;
  const servicioServicios = opciones.servicioServicios ?? serviciosService;
  const actividadId = opciones.actividadId;
  const [actual, setActual] = useState<Actividad | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresActividad>({});
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const prestador = await servicioPrestador.obtenerMio();
      if (prestador === null) {
        setSinPerfil(true);
        setActual(null);
        setErrorCarga(null);
        return;
      }
      setSinPerfil(false);

      const negocios = await servicioNegocio.listarMios();
      const propios: Lugar[] = [];
      for (const negocio of negocios) {
        propios.push(...(await servicioNegocio.listarLugares(negocio.id)));
      }
      setLugares(propios);
      setServicios(await servicioServicios.listarDePrestador(prestador.id));

      if (actividadId === undefined) {
        setActual(null);
        setNoEncontrado(false);
      } else {
        const encontrada = await servicio.obtener(actividadId);
        setActual(encontrada);
        setNoEncontrado(encontrada === null);
      }
      setErrorCarga(null);
    } catch (fallo) {
      setErrorCarga(describirError(fallo).mensaje);
    } finally {
      setCargando(false);
    }
  }, [
    actividadId,
    servicio,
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
    setErrorCarga(null);
    await cargar();
  }, [cargar]);

  const guardar = useCallback(
    async (datos: DatosActividadForm): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      const pendientes = servicio.validar(datos);
      if (Object.keys(pendientes).length > 0) {
        const conMensajes: ErroresActividad = {};
        for (const clave of Object.keys(pendientes) as (keyof ErroresActividad)[]) {
          conMensajes[clave] =
            MENSAJES[clave] ?? t('prestador.errores.datosInvalidos');
        }
        setErrores(conMensajes);
        setErrorGuardar(null);
        return false;
      }

      enCurso.current = true;
      setGuardando(true);
      setErrorGuardar(null);
      setErrores({});
      try {
        if (actual === null) {
          await servicio.crear(datos);
        } else {
          await servicio.actualizar(actual.id, datos);
        }
        return true;
      } catch (fallo) {
        const info = describirError(fallo);
        setErrorGuardar(info.mensaje);
        const porCampo: ErroresActividad = {};
        for (const [campo, mensaje] of Object.entries(info.porCampo)) {
          if (campo in MENSAJES) {
            porCampo[campo as keyof ErroresActividad] = mensaje;
          }
        }
        setErrores(porCampo);
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [actual, servicio],
  );

  const eliminar = useCallback(async (): Promise<boolean> => {
    if (actual === null) {
      return false;
    }
    setEliminando(true);
    setErrorGuardar(null);
    try {
      await servicio.eliminar(actual.id);
      return true;
    } catch (fallo) {
      setErrorGuardar(describirError(fallo).mensaje);
      return false;
    } finally {
      setEliminando(false);
    }
  }, [actual, servicio]);

  return {
    actividad: actual,
    lugares,
    servicios,
    cargando,
    errorCarga,
    sinPerfil,
    noEncontrado,
    guardando,
    eliminando,
    errorGuardar,
    errores,
    guardar,
    eliminar,
    recargar,
  };
}
