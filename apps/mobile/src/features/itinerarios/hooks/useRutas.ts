/**
 * Rutas de "Trekko Originals" (FRONT-06 tarea 6). La lista y el detalle salen
 * de la caché local; con red se refresca el pull de `GET /rutas`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { RutaDerivada } from '@trekko/contracts';

import { HORA_INICIO_POR_DEFECTO } from '@/core/config/itinerario';
import { t } from '@/core/i18n/es';

import {
  esErrorDeRed,
  mensajeErrorItinerarios,
} from '../services/errores-itinerarios';
import { ErrorRutaIncompleta } from '../services/generador-local.service';
import {
  ErrorRutaNoEncontrada,
  rutasService,
  type ServicioRutas,
} from '../services/rutas.service';
import type { ItinerarioVista, RutaResumen, RutaVista } from '../types';

export interface OpcionesUseRutasDestacadas {
  servicio?: ServicioRutas;
}

export interface EstadoUseRutasDestacadas {
  rutas: RutaResumen[];
  cargando: boolean;
  error: string | null;
  reintentar: () => void;
}

export function useRutasDestacadas(
  opciones: OpcionesUseRutasDestacadas = {},
): EstadoUseRutasDestacadas {
  const servicio = opciones.servicio ?? rutasService;
  const [rutas, setRutas] = useState<RutaResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    let cancelar = (): void => undefined;

    const tarea = setTimeout(() => {
      try {
        cancelar = servicio.observarRutas((lista) => {
          if (!activo) {
            return;
          }
          setRutas(lista);
          setCargando(false);
          setError(null);
        });
      } catch {
        if (activo) {
          setCargando(false);
          setError(t('comun.errorDetalle'));
        }
      }
    }, 0);

    return () => {
      activo = false;
      clearTimeout(tarea);
      cancelar();
    };
  }, [intento, servicio]);

  const reintentar = useCallback(() => {
    setError(null);
    setCargando(true);
    setIntento((actual) => actual + 1);
  }, []);

  return { rutas, cargando, error, reintentar };
}

export interface OpcionesUseRuta {
  servicio?: ServicioRutas;
  conectado?: boolean | null;
}

export interface EstadoUseRuta {
  ruta: RutaVista | null;
  cargando: boolean;
  usando: boolean;
  derivando: boolean;
  error: string | null;
  guardado: ItinerarioVista | null;
  usar: (fecha: string) => Promise<ItinerarioVista | null>;
  derivar: (titulo?: string) => Promise<RutaDerivada | null>;
  recargar: () => Promise<void>;
}

export function useRuta(id: string, opciones: OpcionesUseRuta = {}): EstadoUseRuta {
  const servicio = opciones.servicio ?? rutasService;
  const conectado = opciones.conectado;
  const [ruta, setRuta] = useState<RutaVista | null>(null);
  const [cargando, setCargando] = useState(true);
  const [usando, setUsando] = useState(false);
  const [derivando, setDerivando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<ItinerarioVista | null>(null);
  // Un doble toque en «Usar esta ruta» no debe crear dos itinerarios.
  const enCurso = useRef(false);

  const cargar = useCallback(
    async (remoto = false): Promise<void> => {
      try {
        const encontrada = await servicio.obtenerRuta(id, { remoto });
        setRuta(encontrada);
        setError(
          encontrada === null ? t('itinerarios.rutas.noEncontradaDetalle') : null,
        );
      } catch {
        setError(t('comun.errorDetalle'));
      } finally {
        setCargando(false);
      }
    },
    [id, servicio],
  );

  useEffect(() => {
    let activo = true;

    const tarea = setTimeout(() => {
      void (async () => {
        if (id.length === 0) {
          setCargando(false);
          return;
        }
        // Primero pinta la copia local; el pull de E-15 va en segundo plano.
        if (activo) {
          await cargar();
        }
        if (conectado === true) {
          try {
            await servicio.sincronizar();
            if (activo) {
              await cargar(true);
            }
          } catch (fallo) {
            if (!esErrorDeRed(fallo) && activo) {
              setError(mensajeErrorItinerarios(fallo));
            }
          }
        }
      })();
    }, 0);

    return () => {
      activo = false;
      clearTimeout(tarea);
    };
  }, [cargar, conectado, id, servicio]);

  const usar = useCallback(
    async (fecha: string): Promise<ItinerarioVista | null> => {
      if (enCurso.current) {
        return null;
      }

      enCurso.current = true;
      setUsando(true);
      setError(null);
      try {
        const vista = await servicio.usarRuta(
          id,
          fecha,
          HORA_INICIO_POR_DEFECTO,
          conectado ?? null,
        );
        setGuardado(vista);
        return vista;
      } catch (fallo) {
        if (fallo instanceof ErrorRutaIncompleta) {
          setError(t('itinerarios.rutas.incompleta'));
        } else if (fallo instanceof ErrorRutaNoEncontrada) {
          setError(t('itinerarios.rutas.noEncontradaDetalle'));
        } else if (esErrorDeRed(fallo)) {
          setError(t('comun.sinConexionDetalle'));
        } else {
          setError(mensajeErrorItinerarios(fallo));
        }
        return null;
      } finally {
        enCurso.current = false;
        setUsando(false);
      }
    },
    [conectado, id, servicio],
  );

  const derivar = useCallback(
    async (titulo?: string): Promise<RutaDerivada | null> => {
      if (enCurso.current) {
        return null;
      }
      enCurso.current = true;
      setDerivando(true);
      setError(null);
      try {
        return await servicio.derivarRuta(id, titulo);
      } catch (fallo) {
        setError(
          esErrorDeRed(fallo)
            ? t('itinerarios.rutas.derivarError')
            : mensajeErrorItinerarios(fallo),
        );
        return null;
      } finally {
        enCurso.current = false;
        setDerivando(false);
      }
    },
    [id, servicio],
  );

  return {
    ruta,
    cargando,
    usando,
    derivando,
    error,
    guardado,
    usar,
    derivar,
    recargar: cargar,
  };
}
