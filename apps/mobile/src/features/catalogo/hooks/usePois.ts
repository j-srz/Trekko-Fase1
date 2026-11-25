/**
 * Lista de POIs de Inicio (FRONT-04 tarea 1).
 *
 * - La lista sale SIEMPRE de la caché local (observable de WatermelonDB): la
 *   pantalla no espera red (RNF-01).
 * - Si hay conexión confirmada, dispara un sync en segundo plano y refresca la
 *   fecha del último sync.
 * - Los filtros se aplican en memoria sobre los datos locales.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { t } from '@/core/i18n/es';

import { filtrarPois } from '../filtros';
import { catalogoService, type ServicioCatalogo } from '../services/catalogo.service';
import { esErrorDeRed } from '../services/errores-catalogo';
import type { FiltrosPoi, PoiVista } from '../types';

export interface OpcionesUsePois {
  /** Solo para pruebas: sustituye al servicio real. */
  servicio?: ServicioCatalogo;
  /** `true` = hay red confirmada; `false` = sin conexión; `null` = aún no se sabe. */
  conectado?: boolean | null;
}

export interface EstadoUsePois {
  /** Lista ya filtrada y ordenada (destacados primero). */
  pois: PoiVista[];
  /** Universo local sin filtrar (para derivar categorías y contar resultados). */
  todos: PoiVista[];
  cargando: boolean;
  sincronizando: boolean;
  error: string | null;
  ultimaSincronizacion: string | null;
  recargar: () => Promise<void>;
}

export function usePois(
  filtros: FiltrosPoi,
  opciones: OpcionesUsePois = {},
): EstadoUsePois {
  const servicio = opciones.servicio ?? catalogoService;
  const conectado = opciones.conectado;
  const [todos, setTodos] = useState<PoiVista[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ultimaSincronizacion, setUltimaSincronizacion] = useState<string | null>(null);
  const enCurso = useRef(false);

  const leerUltimaSincronizacion = useCallback(async () => {
    try {
      setUltimaSincronizacion(await servicio.obtenerUltimaSincronizacion());
    } catch {
      // Sin marca de sync el banner muestra "aún no sincronizado".
    }
  }, [servicio]);

  const iniciarSuscripcion = useCallback(
    (alCambiar: (lista: PoiVista[]) => void): (() => void) => {
      try {
        return servicio.observarPois(alCambiar);
      } catch {
        setCargando(false);
        setError(t('comun.errorDetalle'));
        return () => undefined;
      }
    },
    [servicio],
  );

  // Suscripción a la caché local (inmediata, sin red). Se inicia en el
  // siguiente tick para no encadenar renders durante el montaje.
  useEffect(() => {
    let activo = true;
    let cancelar = (): void => undefined;

    const tarea = setTimeout(() => {
      cancelar = iniciarSuscripcion((lista) => {
        if (!activo) {
          return;
        }
        setTodos(lista);
        setCargando(false);
      });
      void leerUltimaSincronizacion();
    }, 0);

    return () => {
      activo = false;
      clearTimeout(tarea);
      cancelar();
    };
  }, [iniciarSuscripcion, leerUltimaSincronizacion]);

  const recargar = useCallback(async () => {
    if (enCurso.current) {
      return;
    }
    enCurso.current = true;
    setSincronizando(true);
    try {
      await servicio.sincronizar();
      setError(null);
      await leerUltimaSincronizacion();
    } catch (fallo) {
      // Sin red el banner de conexión ya explica la situación; no duplicamos.
      if (!esErrorDeRed(fallo)) {
        setError(t('comun.errorDetalle'));
      }
    } finally {
      enCurso.current = false;
      setSincronizando(false);
    }
  }, [leerUltimaSincronizacion, servicio]);

  // Sync en segundo plano solo cuando la red está confirmada. Se difiere un
  // tick para no encadenar renders durante el montaje de la pantalla.
  useEffect(() => {
    if (conectado !== true) {
      return;
    }
    const tarea = setTimeout(() => {
      void recargar();
    }, 0);
    return () => clearTimeout(tarea);
  }, [conectado, recargar]);

  const pois = useMemo(() => filtrarPois(todos, filtros), [filtros, todos]);

  return {
    pois,
    todos,
    cargando,
    sincronizando,
    error,
    ultimaSincronizacion,
    recargar,
  };
}
