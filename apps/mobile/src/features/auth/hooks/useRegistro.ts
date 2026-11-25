/**
 * Hook del formulario de registro (FRONT-03 tareas 1 y 4).
 *
 * E-01 devuelve la sesión ya iniciada, así que tras un registro válido la app
 * entra directa a `(tabs)` (decisión F0303-03). El aviso de privacidad es
 * obligatorio antes de enviar.
 */
import { useCallback, useRef, useState } from 'react';

import type { AuthService } from '../services/auth.service';
import { authService } from '../services/auth.service';
import { describirError } from '../services/errores-auth';
import type { ErroresRegistro, ValoresRegistro } from '../types';
import { hayErrores, validarRegistro } from '../validacion';

export interface OpcionesUseRegistro {
  servicio?: Pick<AuthService, 'registrar'>;
}

export interface EstadoUseRegistro {
  valores: ValoresRegistro;
  errores: ErroresRegistro;
  errorGeneral: string | null;
  reintentable: boolean;
  enviando: boolean;
  cambiarNombre: (nombre: string) => void;
  cambiarCorreo: (correo: string) => void;
  cambiarPassword: (password: string) => void;
  cambiarAceptaAviso: (aceptaAviso: boolean) => void;
  enviar: () => Promise<boolean>;
}

function sinCampo<T extends object>(errores: T, campo: keyof T): T {
  const copia = { ...errores };
  delete copia[campo];
  return copia;
}

export function useRegistro(opciones: OpcionesUseRegistro = {}): EstadoUseRegistro {
  const servicio = opciones.servicio ?? authService;
  const [valores, setValores] = useState<ValoresRegistro>({
    nombre: '',
    correo: '',
    password: '',
    aceptaAviso: false,
  });
  const [errores, setErrores] = useState<ErroresRegistro>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [reintentable, setReintentable] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const enCurso = useRef(false);

  const cambiarNombre = useCallback((nombre: string) => {
    setValores((previos) => ({ ...previos, nombre }));
    setErrores((previos) => sinCampo(previos, 'nombre'));
    setErrorGeneral(null);
  }, []);

  const cambiarCorreo = useCallback((correo: string) => {
    setValores((previos) => ({ ...previos, correo }));
    setErrores((previos) => sinCampo(previos, 'correo'));
    setErrorGeneral(null);
  }, []);

  const cambiarPassword = useCallback((password: string) => {
    setValores((previos) => ({ ...previos, password }));
    setErrores((previos) => sinCampo(previos, 'password'));
    setErrorGeneral(null);
  }, []);

  const cambiarAceptaAviso = useCallback((aceptaAviso: boolean) => {
    setValores((previos) => ({ ...previos, aceptaAviso }));
    setErrores((previos) => sinCampo(previos, 'aceptaAviso'));
    setErrorGeneral(null);
  }, []);

  const enviar = useCallback(async (): Promise<boolean> => {
    if (enCurso.current) {
      return false;
    }

    const erroresLocales = validarRegistro(valores);
    setErrores(erroresLocales);
    setErrorGeneral(null);
    setReintentable(false);

    if (hayErrores(erroresLocales)) {
      return false;
    }

    enCurso.current = true;
    setEnviando(true);
    try {
      await servicio.registrar({
        nombre: valores.nombre,
        correo: valores.correo,
        password: valores.password,
        aceptaAviso: true,
      });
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
    cambiarNombre,
    cambiarCorreo,
    cambiarPassword,
    cambiarAceptaAviso,
    enviar,
  };
}
