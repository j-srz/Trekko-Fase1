/**
 * Favorito de una ficha (E-52). El toggle es optimista: pinta el nuevo estado
 * al instante y lo revierte si la API falla. Si la consulta inicial responde
 * 401, el botón queda deshabilitado en lugar de mostrar un error persistente.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '@/core/i18n/es';

import {
  describirErrorFicha,
  esErrorDeRed,
  esSinSesion,
} from '../services/errores-fichas';
import {
  experienciaService,
  type ServicioExperiencia,
} from '../services/experiencia.service';

export interface OpcionesUseFavorito {
  servicio?: ServicioExperiencia;
}

export interface EstadoUseFavorito {
  esFavorito: boolean;
  disponible: boolean;
  cargando: boolean;
  guardando: boolean;
  error: string | null;
  alternar: () => Promise<void>;
  limpiarError: () => void;
}

export function useFavorito(
  fichaId: string,
  opciones: OpcionesUseFavorito = {},
): EstadoUseFavorito {
  const servicio = opciones.servicio ?? experienciaService;
  const [esFavorito, setEsFavorito] = useState(false);
  const [disponible, setDisponible] = useState(false);
  const [cargando, setCargando] = useState(fichaId.length > 0);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    if (fichaId.length === 0) {
      setCargando(false);
      return;
    }
    try {
      const estado = await servicio.consultarFavorito(fichaId);
      setEsFavorito(estado.esFavorito);
      setDisponible(true);
    } catch (fallo) {
      if (!esSinSesion(fallo)) {
        setError(
          esErrorDeRed(fallo)
            ? t('ficha.favError')
            : describirErrorFicha(fallo).mensaje,
        );
      }
      setDisponible(false);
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

  const alternar = useCallback(async () => {
    if (!disponible || enCurso.current) {
      return;
    }
    enCurso.current = true;
    const anterior = esFavorito;
    setEsFavorito(!anterior);
    setGuardando(true);
    setError(null);
    try {
      const estado = await servicio.marcarFavorito(fichaId, !anterior);
      setEsFavorito(estado.favorito);
    } catch (fallo) {
      setEsFavorito(anterior);
      setError(
        esErrorDeRed(fallo) ? t('ficha.favError') : describirErrorFicha(fallo).mensaje,
      );
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  }, [disponible, esFavorito, fichaId, servicio]);

  const limpiarError = useCallback(() => setError(null), []);

  return {
    esFavorito,
    disponible,
    cargando,
    guardando,
    error,
    alternar,
    limpiarError,
  };
}
