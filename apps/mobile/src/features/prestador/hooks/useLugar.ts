/**
 * Alta/edición de un lugar del negocio (E-48).
 *
 * Resuelve el primer negocio del prestador (el API devuelve lista). Después de
 * guardar, las pantallas vuelven a `Mi negocio`, que recarga la lista.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Lugar, NegocioPropio } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import { describirError } from '../services/errores-prestador';
import {
  aActualizacionLugar,
  aCreacionLugar,
  validarLugar,
  type DatosLugarForm,
  type ErrorLugar,
  type ErroresLugar,
} from '../services/lugar-form';
import {
  negocioService,
  type ServicioNegocio,
} from '../services/negocio.service';

const MENSAJES: Record<ErrorLugar, string> = {
  nombre: t('prestador.lugar.errorNombre'),
  categoriaSlug: t('prestador.lugar.errorCategoria'),
  municipioId: t('prestador.lugar.errorMunicipio'),
  ubicacion: t('prestador.lugar.errorCoordenadas'),
  horario: t('prestador.lugar.errorHorario'),
};

export interface OpcionesUseLugar {
  servicio?: ServicioNegocio;
  lugarId?: string;
}

export interface EstadoUseLugar {
  negocio: NegocioPropio | null;
  lugar: Lugar | null;
  cargando: boolean;
  errorCarga: string | null;
  sinNegocio: boolean;
  noEncontrado: boolean;
  guardando: boolean;
  errorGuardar: string | null;
  errores: ErroresLugar;
  guardar: (datos: DatosLugarForm) => Promise<boolean>;
  recargar: () => Promise<void>;
}

export function useLugar(opciones: OpcionesUseLugar = {}): EstadoUseLugar {
  const servicio = opciones.servicio ?? negocioService;
  const lugarId = opciones.lugarId;
  const [negocio, setNegocio] = useState<NegocioPropio | null>(null);
  const [lugar, setLugar] = useState<Lugar | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [sinNegocio, setSinNegocio] = useState(false);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresLugar>({});
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const negocios = await servicio.listarMios();
      const primero = negocios[0] ?? null;
      setNegocio(primero);
      setSinNegocio(primero === null);
      if (primero === null || lugarId === undefined) {
        setLugar(null);
        setErrorCarga(null);
        return;
      }
      const lugares = await servicio.listarLugares(primero.id);
      const actual = lugares.find((fila) => fila.id === lugarId) ?? null;
      setLugar(actual);
      setNoEncontrado(actual === null);
      setErrorCarga(null);
    } catch (error) {
      setErrorCarga(describirError(error).mensaje);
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
    setCargando(true);
    setErrorCarga(null);
    await cargar();
  }, [cargar]);

  const guardar = useCallback(
    async (datos: DatosLugarForm): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      const pendientes = validarLugar(datos);
      if (Object.keys(pendientes).length > 0) {
        setErrores(pendientes);
        setErrorGuardar(null);
        return false;
      }

      const actual = negocio;
      if (actual === null) {
        setErrorGuardar(t('prestador.lugar.sinNegocio'));
        return false;
      }

      enCurso.current = true;
      setGuardando(true);
      setErrorGuardar(null);
      setErrores({});
      try {
        if (lugar === null) {
          await servicio.crearLugar(actual.id, aCreacionLugar(datos));
        } else {
          await servicio.actualizarLugar(
            lugar.id,
            aActualizacionLugar(datos, lugar),
          );
        }
        return true;
      } catch (error) {
        const info = describirError(error);
        setErrorGuardar(info.mensaje);
        const porCampo: ErroresLugar = {};
        for (const [campo, mensaje] of Object.entries(info.porCampo)) {
          if (campo in MENSAJES) {
            porCampo[campo as keyof ErroresLugar] = mensaje;
          }
        }
        setErrores(porCampo);
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [lugar, negocio, servicio],
  );

  return {
    negocio,
    lugar,
    cargando,
    errorCarga,
    sinNegocio,
    noEncontrado,
    guardando,
    errorGuardar,
    errores,
    guardar,
    recargar,
  };
}
