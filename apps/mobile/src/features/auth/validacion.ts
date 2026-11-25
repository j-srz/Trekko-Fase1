/**
 * Validación local de los formularios de acceso (FRONT-03 tarea 1).
 *
 * Es pura y sin dependencias de React para poder probarla directamente. Las
 * reglas replican el contrato de E-01/E-02: correo con formato válido, nombre
 * de 2–80 caracteres, contraseña de 8 caracteres como mínimo y 72 **bytes**
 * UTF-8 como máximo, y aviso de privacidad aceptado.
 */
import { t } from '@/core/i18n/es';

import type { ErroresLogin, ErroresRegistro, ValoresLogin, ValoresRegistro } from './types';

/** Formato de correo deliberadamente simple y sin espacios. */
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const MIN_CARACTERES_PASSWORD = 8;
const MAX_BYTES_PASSWORD = 72;
const MIN_CARACTERES_NOMBRE = 2;
const MAX_CARACTERES_NOMBRE = 80;

/**
 * Longitud en bytes UTF-8 de un texto. Se calcula a mano para no depender de
 * `TextEncoder` (no garantizado en Hermes/RN 0.88).
 */
export function bytesUtf8(texto: string): number {
  let bytes = 0;
  for (const caracter of texto) {
    const codigo = caracter.codePointAt(0) ?? 0;
    if (codigo <= 0x7f) {
      bytes += 1;
    } else if (codigo <= 0x7ff) {
      bytes += 2;
    } else if (codigo <= 0xffff) {
      bytes += 3;
    } else {
      bytes += 4;
    }
  }
  return bytes;
}

export function validarCorreo(valor: string): string | undefined {
  const correo = valor.trim();
  if (correo.length === 0) {
    return t('auth.errores.correoRequerido');
  }
  if (!PATRON_CORREO.test(correo)) {
    return t('auth.errores.correoInvalido');
  }
  return undefined;
}

export function validarPassword(valor: string): string | undefined {
  if (valor.length === 0) {
    return t('auth.errores.contrasenaRequerida');
  }
  if ([...valor].length < MIN_CARACTERES_PASSWORD) {
    return t('auth.errores.contrasenaCorta');
  }
  if (bytesUtf8(valor) > MAX_BYTES_PASSWORD) {
    return t('auth.errores.contrasenaLarga');
  }
  return undefined;
}

export function validarNombre(valor: string): string | undefined {
  const nombre = valor.trim();
  if (nombre.length === 0) {
    return t('auth.errores.nombreRequerido');
  }
  if (nombre.length < MIN_CARACTERES_NOMBRE) {
    return t('auth.errores.nombreCorto');
  }
  if (nombre.length > MAX_CARACTERES_NOMBRE) {
    return t('auth.errores.nombreLargo');
  }
  return undefined;
}

export function validarLogin(valores: ValoresLogin): ErroresLogin {
  const errores: ErroresLogin = {};
  const correo = validarCorreo(valores.correo);
  const password = validarPassword(valores.password);

  if (correo !== undefined) {
    errores.correo = correo;
  }
  if (password !== undefined) {
    errores.password = password;
  }
  return errores;
}

export function validarRegistro(valores: ValoresRegistro): ErroresRegistro {
  const errores: ErroresRegistro = { ...validarLogin(valores) };
  const nombre = validarNombre(valores.nombre);

  if (nombre !== undefined) {
    errores.nombre = nombre;
  }
  if (!valores.aceptaAviso) {
    errores.aceptaAviso = t('auth.errores.avisoRequerido');
  }
  return errores;
}

/** true si el objeto de errores tiene al menos una clave. */
export function hayErrores(errores: object): boolean {
  return Object.values(errores).some((valor) => valor !== undefined);
}
