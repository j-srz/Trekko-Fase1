/**
 * Flujo «Ya estuve aquí»: check-in → reseña opcional → aporte opcional.
 *
 * Online-only en Ola 2: si el check-in falla por red, se avisa y NO se encola
 * en `cola_sync` (pendiente documentado). El `opId` del check-in se genera una
 * vez y se reutiliza al reintentar para que la API no duplique la visita.
 */
import { useCallback, useRef, useState } from 'react';

import type {
  Aporte,
  CheckIn,
  CriterioResena,
  Resena,
} from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import {
  describirErrorFicha,
  esErrorDeRed,
} from '../services/errores-fichas';
import {
  experienciaService,
  type ServicioExperiencia,
} from '../services/experiencia.service';
import {
  PASOS_EXPERIENCIA,
  TIPO_APORTE_DURACION,
  type PasoExperiencia,
} from '../types';

export interface OpcionesUseExperiencia {
  servicio?: ServicioExperiencia;
}

export interface EstadoUseExperiencia {
  paso: number;
  pasoActual: PasoExperiencia;
  checkIn: CheckIn | null;
  resena: Resena | null;
  aporte: Aporte | null;
  guardando: boolean;
  error: string | null;
  sinRed: boolean;
  mensajeExito: string | null;
  registrarVisita: (duracionMin?: number | null) => Promise<boolean>;
  publicarResena: (
    calificacion: number,
    texto: string,
    criterios: CriterioResena[],
  ) => Promise<boolean>;
  omitirResena: () => void;
  enviarAporte: (texto: string, duracionMin: number | null) => Promise<boolean>;
  omitirAporte: () => void;
  reiniciar: () => void;
  limpiarError: () => void;
}

const PASO_CHECKIN = 0;
const PASO_RESENA = 1;
const PASO_APORTE = 2;
const PASO_FIN = 3;

export function useExperiencia(
  fichaId: string,
  opciones: OpcionesUseExperiencia = {},
): EstadoUseExperiencia {
  const servicio = opciones.servicio ?? experienciaService;
  const [paso, setPaso] = useState(PASO_CHECKIN);
  const [checkIn, setCheckIn] = useState<CheckIn | null>(null);
  const [resena, setResena] = useState<Resena | null>(null);
  const [aporte, setAporte] = useState<Aporte | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sinRed, setSinRed] = useState(false);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const enCurso = useRef(false);
  const opId = useRef<string | null>(null);

  const describir = useCallback((fallo: unknown): string => {
    if (esErrorDeRed(fallo)) {
      setSinRed(true);
      return t('ficha.experiencia.offlineDetalle');
    }
    setSinRed(false);
    return describirErrorFicha(fallo).mensaje;
  }, []);

  const registrarVisita = useCallback(
    async (duracionMin?: number | null): Promise<boolean> => {
      if (enCurso.current || fichaId.length === 0) {
        return false;
      }
      enCurso.current = true;
      setGuardando(true);
      setError(null);
      // Se guarda ANTES de la petición: si el servidor insertó el check-in y la
      // respuesta se perdió, el reintento reutiliza el mismo `opId` y la API
      // devuelve el existente en lugar de duplicarlo.
      opId.current = opId.current ?? servicio.nuevoOpId();
      try {
        const creado = await servicio.crearCheckIn(
          fichaId,
          opId.current,
          duracionMin,
        );
        setCheckIn(creado);
        setSinRed(false);
        setPaso(PASO_RESENA);
        return true;
      } catch (fallo) {
        setError(describir(fallo));
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [describir, fichaId, servicio],
  );

  const publicarResena = useCallback(
    async (
      calificacion: number,
      texto: string,
      criterios: CriterioResena[],
    ): Promise<boolean> => {
      if (checkIn === null) {
        setError(t('ficha.experiencia.sinCheckIn'));
        return false;
      }
      if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
        setError(t('ficha.experiencia.requerida'));
        return false;
      }
      if (enCurso.current) {
        return false;
      }
      enCurso.current = true;
      setGuardando(true);
      setError(null);
      try {
        const creada = await servicio.crearResena(
          fichaId,
          checkIn.id,
          calificacion,
          texto,
          criterios,
        );
        setResena(creada);
        setSinRed(false);
        setMensajeExito(t('ficha.experiencia.publicar'));
        setPaso(PASO_APORTE);
        return true;
      } catch (fallo) {
        if (esErrorDeRed(fallo) && servicio.guardarResenaOffline) {
          try {
            const local = await servicio.guardarResenaOffline(
              fichaId,
              checkIn.id,
              calificacion,
              texto,
              criterios,
            );
            setResena(local);
            setSinRed(true);
            setMensajeExito(t('ficha.experiencia.guardadaOffline'));
            setPaso(PASO_APORTE);
            return true;
          } catch {
            // Si tampoco se puede guardar localmente, se informa del error.
          }
        }
        setError(describir(fallo));
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [checkIn, describir, fichaId, servicio],
  );

  const omitirResena = useCallback(() => {
    setError(null);
    setPaso(PASO_APORTE);
  }, []);

  const enviarAporte = useCallback(
    async (texto: string, duracionMin: number | null): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      enCurso.current = true;
      setGuardando(true);
      setError(null);
      try {
        const creado = await servicio.crearAporte(
          fichaId,
          TIPO_APORTE_DURACION,
          texto,
          duracionMin,
        );
        setAporte(creado);
        setSinRed(false);
        setMensajeExito(t('ficha.experiencia.aporteEnviado'));
        setPaso(PASO_FIN);
        return true;
      } catch (fallo) {
        if (esErrorDeRed(fallo) && servicio.guardarAporteOffline) {
          try {
            const local = await servicio.guardarAporteOffline(
              fichaId,
              TIPO_APORTE_DURACION,
              texto,
              duracionMin,
            );
            setAporte(local);
            setSinRed(true);
            setMensajeExito(t('ficha.experiencia.guardadaOffline'));
            setPaso(PASO_FIN);
            return true;
          } catch {
            // Si tampoco se puede guardar localmente, se informa del error.
          }
        }
        setError(describir(fallo));
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [describir, fichaId, servicio],
  );

  const omitirAporte = useCallback(() => {
    setError(null);
    setPaso(PASO_FIN);
  }, []);

  const reiniciar = useCallback(() => {
    opId.current = null;
    setPaso(PASO_CHECKIN);
    setCheckIn(null);
    setResena(null);
    setAporte(null);
    setError(null);
    setSinRed(false);
    setMensajeExito(null);
  }, []);

  const limpiarError = useCallback(() => setError(null), []);

  return {
    paso,
    pasoActual: PASOS_EXPERIENCIA[paso] ?? 'checkin',
    checkIn,
    resena,
    aporte,
    guardando,
    error,
    sinRed,
    mensajeExito,
    registrarVisita,
    publicarResena,
    omitirResena,
    enviarAporte,
    omitirAporte,
    reiniciar,
    limpiarError,
  };
}
