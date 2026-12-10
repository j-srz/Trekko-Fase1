/**
 * Perfil del prestador en la UI (E-47).
 *
 * Lee `GET /prestadores/mio`; 404/403 se muestran como «sin perfil» con CTA de
 * alta. El panel es online: no hay caché local de estas entidades.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { PrestadorPropio } from '@trekko/contracts';

import { describirError } from '../services/errores-prestador';
import {
  prestadorService,
  type ServicioPrestador,
} from '../services/prestador.service';
import type { DatosPrestadorForm } from '../types';

export interface OpcionesUsePrestador {
  /** Solo para pruebas: sustituye al servicio real. */
  servicio?: ServicioPrestador;
}

export interface EstadoUsePrestador {
  prestador: PrestadorPropio | null;
  cargando: boolean;
  errorCarga: string | null;
  sinPerfil: boolean;
  recargar: () => Promise<void>;
  guardando: boolean;
  errorGuardar: string | null;
  errores: Record<string, string>;
  crear: (datos: DatosPrestadorForm) => Promise<boolean>;
  actualizar: (datos: DatosPrestadorForm) => Promise<boolean>;
  limpiarError: () => void;
}

export function usePrestador(
  opciones: OpcionesUsePrestador = {},
): EstadoUsePrestador {
  const servicio = opciones.servicio ?? prestadorService;
  const [prestador, setPrestador] = useState<PrestadorPropio | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const actual = await servicio.obtenerMio();
      setPrestador(actual);
      setSinPerfil(actual === null);
      setErrorCarga(null);
    } catch (error) {
      setErrorCarga(describirError(error).mensaje);
    } finally {
      setCargando(false);
    }
  }, [servicio]);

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
    async (accion: () => Promise<PrestadorPropio>): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      enCurso.current = true;
      setGuardando(true);
      setErrorGuardar(null);
      setErrores({});
      try {
        const actualizado = await accion();
        setPrestador(actualizado);
        setSinPerfil(false);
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
    [],
  );

  const crear = useCallback(
    (datos: DatosPrestadorForm) => guardar(() => servicio.crear(datos)),
    [guardar, servicio],
  );

  const actualizar = useCallback(
    (datos: DatosPrestadorForm) => guardar(() => servicio.actualizar(datos)),
    [guardar, servicio],
  );

  const limpiarError = useCallback(() => {
    setErrorGuardar(null);
    setErrores({});
  }, []);

  return {
    prestador,
    cargando,
    errorCarga,
    sinPerfil,
    recargar,
    guardando,
    errorGuardar,
    errores,
    crear,
    actualizar,
    limpiarError,
  };
}
