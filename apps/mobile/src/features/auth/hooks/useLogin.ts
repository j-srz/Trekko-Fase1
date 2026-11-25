/**
 * Hook del formulario de inicio de sesión (FRONT-03 tarea 4).
 *
 * Valida localmente antes de enviar, evita el doble envío (ref + estado) y
 * traduce los fallos a mensajes sin revelar si el correo existe.
 */
import { useCallback, useRef, useState } from 'react';

import type { AuthService } from '../services/auth.service';
import { authService } from '../services/auth.service';
import { describirError } from '../services/errores-auth';
import type { ErroresLogin, ValoresLogin } from '../types';
import { hayErrores, validarLogin } from '../validacion';

export interface OpcionesUseLogin {
  servicio?: Pick<AuthService, 'iniciarSesion'>;
}

export interface EstadoUseLogin {
  valores: ValoresLogin;
  errores: ErroresLogin;
  errorGeneral: string | null;
  reintentable: boolean;
  enviando: boolean;
  cambiarCorreo: (correo: string) => void;
  cambiarPassword: (password: string) => void;
  enviar: () => Promise<boolean>;
}

export function useLogin(opciones: OpcionesUseLogin = {}): EstadoUseLogin {
  const servicio = opciones.servicio ?? authService;
  const [valores, setValores] = useState<ValoresLogin>({ correo: '', password: '' });
  const [errores, setErrores] = useState<ErroresLogin>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [reintentable, setReintentable] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const enCurso = useRef(false);

  const cambiarCorreo = useCallback((correo: string) => {
    setValores((previos) => ({ ...previos, correo }));
    setErrores((previos) => {
      const copia = { ...previos };
      delete copia.correo;
      return copia;
    });
    setErrorGeneral(null);
  }, []);

  const cambiarPassword = useCallback((password: string) => {
    setValores((previos) => ({ ...previos, password }));
    setErrores((previos) => {
      const copia = { ...previos };
      delete copia.password;
      return copia;
    });
    setErrorGeneral(null);
  }, []);

  const enviar = useCallback(async (): Promise<boolean> => {
    // Segundo toque mientras hay petición: no se duplica.
    if (enCurso.current) {
      return false;
    }

    const erroresLocales = validarLogin(valores);
    setErrores(erroresLocales);
    setErrorGeneral(null);
    setReintentable(false);

    if (hayErrores(erroresLocales)) {
      return false;
    }

    enCurso.current = true;
    setEnviando(true);
    try {
      await servicio.iniciarSesion(valores);
      return true;
    } catch (error) {
      const info = describirError(error);
      setErrorGeneral(info.mensaje);
      setErrores(info.porCampo);
      setReintentable(info.reintentable);
      return false;
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  }, [servicio, valores]);

  return {
    valores,
    errores,
    errorGeneral,
    reintentable,
    enviando,
    cambiarCorreo,
    cambiarPassword,
    enviar,
  };
}
