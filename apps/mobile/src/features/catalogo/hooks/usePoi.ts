/**
 * Ficha de un POI (FRONT-04 tarea 4).
 *
 * Lee primero de local y, si hay red, refresca `GET /pois/:id` y cachea el
 * detalle. Sin red conserva la última copia; si el POI nunca se abrió, la
 * pantalla muestra el resumen con estados explícitos ("Horario no disponible").
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '@/core/i18n/es';

import { catalogoService, type ServicioCatalogo } from '../services/catalogo.service';
import { esErrorDeRed, esErrorNoEncontrado } from '../services/errores-catalogo';
import type { PoiVista } from '../types';

export interface OpcionesUsePoi {
  /** Solo para pruebas: sustituye al servicio real. */
  servicio?: ServicioCatalogo;
  /** `false` desactiva el refresco remoto (p. ej. modo offline explícito). */
  refrescar?: boolean;
}

export interface EstadoUsePoi {
  poi: PoiVista | null;
  cargando: boolean;
  actualizando: boolean;
  sinRed: boolean;
  error: string | null;
  recargar: () => Promise<void>;
}

export function usePoi(id: string, opciones: OpcionesUsePoi = {}): EstadoUsePoi {
  const servicio = opciones.servicio ?? catalogoService;
  const refrescar = opciones.refrescar ?? true;
  const [poi, setPoi] = useState<PoiVista | null>(null);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [sinRed, setSinRed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enCurso = useRef(false);

  const actualizar = useCallback(async () => {
    if (enCurso.current || id.length === 0) {
      return;
    }
    enCurso.current = true;
    setActualizando(true);
    try {
      const remoto = await servicio.actualizarPoi(id);
      if (remoto !== null) {
        setPoi(remoto);
      }
      setSinRed(false);
      setError(null);
    } catch (fallo) {
      if (esErrorDeRed(fallo)) {
        setSinRed(true);
      } else if (esErrorNoEncontrado(fallo)) {
        setError(t('catalogo.fichaNoEncontradaDetalle'));
      } else {
        setError(t('comun.errorDetalle'));
      }
    } finally {
      enCurso.current = false;
      setActualizando(false);
    }
  }, [id, servicio]);

  useEffect(() => {
    let vigente = true;

    void (async () => {
      if (id.length === 0) {
        setCargando(false);
        return;
      }

      let local: PoiVista | null = null;
      try {
        local = await servicio.obtenerPoi(id);
        if (vigente) {
          setPoi(local);
        }
      } catch {
        if (vigente) {
          setError(t('comun.errorDetalle'));
        }
      }
      if (vigente) {
        setCargando(false);
      }

      if (!refrescar) {
        return;
      }

      try {
        const remoto = await servicio.actualizarPoi(id);
        if (vigente && remoto !== null) {
          setPoi(remoto);
        }
        if (vigente) {
          setSinRed(false);
          setError(null);
        }
      } catch (fallo) {
        if (!vigente) {
          return;
        }
        if (esErrorDeRed(fallo)) {
          setSinRed(true);
        } else if (esErrorNoEncontrado(fallo)) {
          setError(t('catalogo.fichaNoEncontradaDetalle'));
        } else {
          setError(t('comun.errorDetalle'));
        }
      }
    })();

    return () => {
      vigente = false;
    };
  }, [id, refrescar, servicio]);

  return { poi, cargando, actualizando, sinRed, error, recargar: actualizar };
}
