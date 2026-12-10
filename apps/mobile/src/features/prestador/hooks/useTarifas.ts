/**
 * Tarifas de una ficha (E-51). La edición conserva el formulario si el API
 * rechaza una segunda tarifa base, para que el usuario corrija sin reescribir.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { FichaDetalle, Tarifa } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import { describirError } from '../services/errores-prestador';
import {
  tarifasService,
  type DatosTarifaForm,
  type ErroresTarifa,
  type ServicioTarifas,
} from '../services/tarifas.service';

const MENSAJES: Partial<Record<keyof ErroresTarifa, string>> = {
  nombre: t('prestador.tarifas.errorNombre'),
  precio: t('prestador.tarifas.errorPrecio'),
  vigencia: t('prestador.tarifas.vigenciaAyuda'),
};

export interface OpcionesUseTarifas {
  servicio?: ServicioTarifas;
  fichaId: string;
}

export interface EstadoUseTarifas {
  ficha: FichaDetalle | null;
  tarifas: Tarifa[];
  cargando: boolean;
  errorCarga: string | null;
  noEncontrada: boolean;
  guardando: boolean;
  eliminando: boolean;
  errorGuardar: string | null;
  errores: ErroresTarifa;
  guardar: (datos: DatosTarifaForm, tarifaId?: string) => Promise<boolean>;
  eliminar: (tarifaId: string) => Promise<boolean>;
  recargar: () => Promise<void>;
  limpiarError: () => void;
}

export function useTarifas(opciones: OpcionesUseTarifas): EstadoUseTarifas {
  const servicio = opciones.servicio ?? tarifasService;
  const fichaId = opciones.fichaId;
  const [ficha, setFicha] = useState<FichaDetalle | null>(null);
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresTarifa>({});
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const detalle = await servicio.obtenerFicha(fichaId);
      setFicha(detalle);
      setNoEncontrada(detalle === null);
      if (detalle === null) {
        setTarifas([]);
        setErrorCarga(null);
        return;
      }
      setTarifas(await servicio.listar(fichaId));
      setErrorCarga(null);
    } catch (fallo) {
      setErrorCarga(describirError(fallo).mensaje);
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
    setErrorCarga(null);
    await cargar();
  }, [cargar]);

  const guardar = useCallback(
    async (datos: DatosTarifaForm, tarifaId?: string): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      const pendientes = servicio.validar(datos);
      if (Object.keys(pendientes).length > 0) {
        const conMensajes: ErroresTarifa = {};
        for (const clave of Object.keys(pendientes) as (keyof ErroresTarifa)[]) {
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
        if (tarifaId === undefined) {
          await servicio.crear(fichaId, datos);
        } else {
          await servicio.actualizar(tarifaId, datos);
        }
        await cargar();
        return true;
      } catch (fallo) {
        const info = describirError(fallo);
        setErrorGuardar(info.mensaje);
        setErrores(info.porCampo as ErroresTarifa);
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [cargar, fichaId, servicio],
  );

  const eliminar = useCallback(
    async (tarifaId: string): Promise<boolean> => {
      setEliminando(true);
      setErrorGuardar(null);
      try {
        await servicio.eliminar(tarifaId);
        await cargar();
        return true;
      } catch (fallo) {
        setErrorGuardar(describirError(fallo).mensaje);
        return false;
      } finally {
        setEliminando(false);
      }
    },
    [cargar, servicio],
  );

  const limpiarError = useCallback(() => {
    setErrorGuardar(null);
    setErrores({});
  }, []);

  return {
    ficha,
    tarifas,
    cargando,
    errorCarga,
    noEncontrada,
    guardando,
    eliminando,
    errorGuardar,
    errores,
    guardar,
    eliminar,
    recargar,
    limpiarError,
  };
}
