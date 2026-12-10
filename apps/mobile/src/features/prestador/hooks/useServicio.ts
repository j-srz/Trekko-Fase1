/** Alta/edición de un servicio (E-49). Resuelve los lugares propios para el selector. */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Lugar, Servicio } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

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
  type DatosServicioForm,
  type ErroresServicio,
  type ServicioServicios,
} from '../services/servicios.service';

const MENSAJES: Partial<Record<keyof ErroresServicio, string>> = {
  nombre: t('prestador.servicio.errorNombre'),
  lugarId: t('prestador.servicio.errorLugar'),
  puntoEncuentro: t('prestador.servicio.errorPunto'),
  duracionMin: t('prestador.errores.datosInvalidos'),
  duracionMax: t('prestador.errores.datosInvalidos'),
  precio: t('prestador.errores.datosInvalidos'),
  capacidad: t('prestador.errores.datosInvalidos'),
};

export interface OpcionesUseServicio {
  servicio?: ServicioServicios;
  servicioPrestador?: Pick<ServicioPrestador, 'obtenerMio'>;
  servicioNegocio?: Pick<ServicioNegocio, 'listarMios' | 'listarLugares'>;
  servicioId?: string;
}

export interface EstadoUseServicio {
  servicio: Servicio | null;
  lugares: Lugar[];
  cargando: boolean;
  errorCarga: string | null;
  sinPerfil: boolean;
  noEncontrado: boolean;
  guardando: boolean;
  eliminando: boolean;
  errorGuardar: string | null;
  errores: ErroresServicio;
  guardar: (datos: DatosServicioForm) => Promise<boolean>;
  eliminar: () => Promise<boolean>;
  recargar: () => Promise<void>;
}

export function useServicio(
  opciones: OpcionesUseServicio = {},
): EstadoUseServicio {
  const servicio = opciones.servicio ?? serviciosService;
  const servicioPrestador = opciones.servicioPrestador ?? prestadorService;
  const servicioNegocio = opciones.servicioNegocio ?? negocioService;
  const servicioId = opciones.servicioId;
  const [actual, setActual] = useState<Servicio | null>(null);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresServicio>({});
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const prestador = await servicioPrestador.obtenerMio();
      if (prestador === null) {
        setSinPerfil(true);
        setActual(null);
        setLugares([]);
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

      if (servicioId === undefined) {
        setActual(null);
        setNoEncontrado(false);
      } else {
        const encontrado = await servicio.obtener(servicioId);
        setActual(encontrado);
        setNoEncontrado(encontrado === null);
      }
      setErrorCarga(null);
    } catch (fallo) {
      setErrorCarga(describirError(fallo).mensaje);
    } finally {
      setCargando(false);
    }
  }, [servicio, servicioId, servicioNegocio, servicioPrestador]);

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
    async (datos: DatosServicioForm): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      const pendientes = servicio.validar(datos);
      if (Object.keys(pendientes).length > 0) {
        const conMensajes: ErroresServicio = {};
        for (const clave of Object.keys(pendientes) as (keyof ErroresServicio)[]) {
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
        const porCampo: ErroresServicio = {};
        for (const [campo, mensaje] of Object.entries(info.porCampo)) {
          if (campo in MENSAJES) {
            porCampo[campo as keyof ErroresServicio] = mensaje;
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
    servicio: actual,
    lugares,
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
