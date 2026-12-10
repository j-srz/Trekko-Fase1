/**
 * Negocio propio y sus lugares (E-48). Online-only, sin caché local.
 * `GET /negocios/mio` es una lista; se administra el primer negocio y se
 * informa en pantalla cuando hay más (decisión OLA2B5-04).
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Lugar, NegocioPropio } from '@trekko/contracts';

import { describirError } from '../services/errores-prestador';
import {
  negocioService,
  type DatosNegocioForm,
  type ServicioNegocio,
} from '../services/negocio.service';
import {
  prestadorService,
  type ServicioPrestador,
} from '../services/prestador.service';

export interface OpcionesUseNegocio {
  /** Solo para pruebas. */
  servicio?: ServicioNegocio;
  servicioPrestador?: Pick<ServicioPrestador, 'obtenerMio'>;
}

export interface EstadoUseNegocio {
  negocio: NegocioPropio | null;
  negocios: NegocioPropio[];
  lugares: Lugar[];
  cargando: boolean;
  errorCarga: string | null;
  sinPrestador: boolean;
  sinNegocio: boolean;
  recargar: () => Promise<void>;
  guardando: boolean;
  errorGuardar: string | null;
  errores: Record<string, string>;
  guardar: (datos: DatosNegocioForm) => Promise<boolean>;
  limpiarError: () => void;
}

export function useNegocio(
  opciones: OpcionesUseNegocio = {},
): EstadoUseNegocio {
  const servicio = opciones.servicio ?? negocioService;
  const servicioPrestador = opciones.servicioPrestador ?? prestadorService;
  const [negocios, setNegocios] = useState<NegocioPropio[]>([]);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [sinPrestador, setSinPrestador] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const prestador = await servicioPrestador.obtenerMio();
      if (prestador === null) {
        setSinPrestador(true);
        setNegocios([]);
        setLugares([]);
        setErrorCarga(null);
        return;
      }
      setSinPrestador(false);
      const propios = await servicio.listarMios();
      setNegocios(propios);
      const primero = propios[0];
      if (primero !== undefined) {
        setLugares(await servicio.listarLugares(primero.id));
      } else {
        setLugares([]);
      }
      setErrorCarga(null);
    } catch (error) {
      setErrorCarga(describirError(error).mensaje);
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
    setErrorCarga(null);
    await cargar();
  }, [cargar]);

  const guardar = useCallback(
    async (datos: DatosNegocioForm): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      enCurso.current = true;
      setGuardando(true);
      setErrorGuardar(null);
      setErrores({});
      try {
        const actual = negocios[0];
        if (actual === undefined) {
          await servicio.crear(datos);
        } else {
          await servicio.actualizar(actual.id, {
            nombre: datos.nombre,
            telefono: datos.telefono,
            whatsapp: datos.whatsapp,
          });
        }
        setCargando(true);
        await cargar();
        return true;
      } catch (error) {
        const info = describirError(error);
        setErrorGuardar(info.mensaje);
        setErrores(info.porCampo);
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [cargar, negocios, servicio],
  );

  const limpiarError = useCallback(() => {
    setErrorGuardar(null);
    setErrores({});
  }, []);

  return {
    negocio: negocios[0] ?? null,
    negocios,
    lugares,
    cargando,
    errorCarga,
    sinPrestador,
    sinNegocio: !sinPrestador && negocios.length === 0,
    recargar,
    guardando,
    errorGuardar,
    errores,
    guardar,
    limpiarError,
  };
}
