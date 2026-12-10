/** Fotos por URL de una ficha (E-54). */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { FichaDetalle } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import { describirError } from '../services/errores-prestador';
import {
  fotosService,
  type DatosFotoForm,
  type ServicioFotos,
} from '../services/fotos.service';

export interface OpcionesUseFotos {
  servicio?: ServicioFotos;
  fichaId: string;
}

export interface EstadoUseFotos {
  ficha: FichaDetalle | null;
  cargando: boolean;
  errorCarga: string | null;
  noEncontrada: boolean;
  guardando: boolean;
  errorGuardar: string | null;
  errorUrl: string | null;
  agregar: (datos: DatosFotoForm) => Promise<boolean>;
  recargar: () => Promise<void>;
}

export function useFotos(opciones: OpcionesUseFotos): EstadoUseFotos {
  const servicio = opciones.servicio ?? fotosService;
  const fichaId = opciones.fichaId;
  const [ficha, setFicha] = useState<FichaDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const enCurso = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const detalle = await servicio.obtenerFicha(fichaId);
      setFicha(detalle);
      setNoEncontrada(detalle === null);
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

  const agregar = useCallback(
    async (datos: DatosFotoForm): Promise<boolean> => {
      if (enCurso.current) {
        return false;
      }
      if (servicio.validar(datos) !== null) {
        setErrorUrl(t('prestador.fotos.errorUrl'));
        return false;
      }

      enCurso.current = true;
      setGuardando(true);
      setErrorGuardar(null);
      setErrorUrl(null);
      try {
        await servicio.crear(fichaId, datos);
        await cargar();
        return true;
      } catch (fallo) {
        setErrorGuardar(describirError(fallo).mensaje);
        return false;
      } finally {
        enCurso.current = false;
        setGuardando(false);
      }
    },
    [cargar, fichaId, servicio],
  );

  return {
    ficha,
    cargando,
    errorCarga,
    noEncontrada,
    guardando,
    errorGuardar,
    errorUrl,
    agregar,
    recargar,
  };
}
