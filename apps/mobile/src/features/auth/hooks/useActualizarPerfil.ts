/**
 * Edición del nombre visible del perfil (E-06). Valida en cliente (2–80
 * caracteres), evita el doble envío y traduce los errores del API.
 */
import { useCallback, useRef, useState } from 'react';

import { t } from '@/core/i18n/es';

import { authService, type AuthService } from '../services/auth.service';
import { describirError } from '../services/errores-auth';

export interface OpcionesUseActualizarPerfil {
  /** Solo para pruebas: sustituye al servicio real. */
  servicio?: Pick<AuthService, 'actualizarPerfil'>;
  nombreInicial: string;
}

export interface EstadoUseActualizarPerfil {
  nombre: string;
  error: string | null;
  errorNombre: string | undefined;
  guardando: boolean;
  cambiarNombre: (nombre: string) => void;
  guardar: () => Promise<boolean>;
}

const MIN_NOMBRE = 2;
const MAX_NOMBRE = 80;

export function useActualizarPerfil(
  opciones: OpcionesUseActualizarPerfil,
): EstadoUseActualizarPerfil {
  const servicio = opciones.servicio ?? authService;
  const [nombre, setNombre] = useState(opciones.nombreInicial);
  const [error, setError] = useState<string | null>(null);
  const [errorNombre, setErrorNombre] = useState<string | undefined>(undefined);
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);

  const cambiarNombre = useCallback((siguiente: string) => {
    setNombre(siguiente);
    setErrorNombre(undefined);
    setError(null);
  }, []);

  const guardar = useCallback(async (): Promise<boolean> => {
    if (enCurso.current) {
      return false;
    }

    const limpio = nombre.trim();
    if (limpio.length < MIN_NOMBRE) {
      setErrorNombre(t('auth.errores.nombreCorto'));
      return false;
    }
    if (limpio.length > MAX_NOMBRE) {
      setErrorNombre(t('auth.errores.nombreLargo'));
      return false;
    }

    enCurso.current = true;
    setGuardando(true);
    setError(null);
    try {
      await servicio.actualizarPerfil(limpio);
      setNombre(limpio);
      return true;
    } catch (fallo) {
      const info = describirError(fallo);
      setError(info.mensaje);
      setErrorNombre(info.porCampo.nombre);
      return false;
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  }, [nombre, servicio]);

  return { nombre, error, errorNombre, guardando, cambiarNombre, guardar };
}
