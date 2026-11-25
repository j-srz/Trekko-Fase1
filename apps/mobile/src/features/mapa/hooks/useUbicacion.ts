/**
 * Estado de ubicación del mapa (FRONT-05 tarea 3).
 *
 * Al montar solo CONSULTA el permiso; si ya estaba concedido obtiene una
 * posición puntual sin volver a preguntar. El diálogo del sistema se abre
 * únicamente cuando el usuario pulsa «Usar mi ubicación». No hay seguimiento
 * continuo ni ubicación en segundo plano.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { PuntoGeo } from '@trekko/contracts';

import {
  ubicacionService,
  type ResultadoUbicacion,
  type ServicioUbicacion,
} from '../services/ubicacion.service';

export type EstadoUbicacion =
  | 'inicial'
  | 'solicitando'
  | 'concedido'
  | 'denegado'
  | 'error';

export interface EstadoUseUbicacion {
  estado: EstadoUbicacion;
  posicion: PuntoGeo | null;
  puedeReintentar: boolean;
  solicitar: () => Promise<void>;
  /** Abre los ajustes del sistema si el permiso es permanente-negativo. */
  abrirAjustes: () => Promise<boolean>;
}

export interface OpcionesUseUbicacion {
  /** Solo para pruebas: sustituye a `expo-location`. */
  servicio?: ServicioUbicacion;
}

export function useUbicacion(opciones: OpcionesUseUbicacion = {}): EstadoUseUbicacion {
  const servicio = opciones.servicio ?? ubicacionService;
  const [estado, setEstado] = useState<EstadoUbicacion>('inicial');
  const [posicion, setPosicion] = useState<PuntoGeo | null>(null);
  const [puedeReintentar, setPuedeReintentar] = useState(true);
  // El diálogo del sistema solo debe abrirse una vez por toque.
  const enCurso = useRef(false);

  useEffect(() => {
    let vigente = true;

    void (async () => {
      let permiso: Awaited<ReturnType<ServicioUbicacion['permisoActual']>>;
      try {
        permiso = await servicio.permisoActual();
      } catch {
        if (vigente) {
          setEstado('error');
        }
        return;
      }

      if (!vigente || permiso !== 'concedido') {
        if (vigente && permiso === 'denegado') {
          setEstado('denegado');
          setPuedeReintentar(false);
        }
        return;
      }

      const resultado = await servicio.posicionActual();
      if (!vigente) {
        return;
      }

      if (resultado.estado === 'concedido') {
        setPosicion({ lat: resultado.lat, lng: resultado.lng });
        setEstado('concedido');
      } else {
        setEstado(resultado.estado === 'denegado' ? 'denegado' : 'error');
      }
    })();

    return () => {
      vigente = false;
    };
  }, [servicio]);

  const solicitar = useCallback(async () => {
    if (enCurso.current) {
      return;
    }

    enCurso.current = true;
    setEstado('solicitando');

    let resultado: ResultadoUbicacion;
    try {
      resultado = await servicio.solicitar();
    } catch {
      resultado = { estado: 'error' };
    } finally {
      enCurso.current = false;
    }

    if (resultado.estado === 'concedido') {
      setPosicion({ lat: resultado.lat, lng: resultado.lng });
      setEstado('concedido');
      setPuedeReintentar(true);
      return;
    }

    if (resultado.estado === 'denegado') {
      setEstado('denegado');
      setPuedeReintentar(resultado.puedeReintentar);
      return;
    }

    setEstado('error');
  }, [servicio]);

  const abrirAjustes = useCallback((): Promise<boolean> => {
    return servicio.abrirAjustes();
  }, [servicio]);

  return { estado, posicion, puedeReintentar, solicitar, abrirAjustes };
}
