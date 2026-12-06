/**
 * Tipos y constantes de UI del módulo de autenticación (FRONT-03).
 *
 * Las constantes existen para que los componentes no escriban cadenas técnicas
 * literales en JSX (regla `react/jsx-no-literals`, F0101-11): rutas, teclados,
 * roles de accesibilidad y testIDs se pasan como expresión.
 */
import type { TextInputProps } from 'react-native';

import type { TipoBanner, VarianteBoton } from '@/shared/ui';

/** Rutas del grupo `(auth)` y destino con sesión. */
export const RUTAS = {
  login: '/login',
  registro: '/registro',
  avisoPrivacidad: '/aviso-privacidad',
  inicio: '/inicio',
} as const;

export type RutaAuth = (typeof RUTAS)[keyof typeof RUTAS];

/** Grupo de rutas de autenticación (primer segmento de expo-router). */
export const GRUPO_AUTH = '(auth)';

export const TECLADO = {
  correo: 'email-address',
} as const satisfies Record<string, TextInputProps['keyboardType']>;

export const AUTOCOMPLETAR = {
  nombre: 'name',
  correo: 'email',
  contrasena: 'current-password',
  contrasenaNueva: 'new-password',
} as const satisfies Record<string, TextInputProps['autoComplete']>;

export const TIPO_CONTENIDO = {
  correo: 'emailAddress',
  contrasena: 'password',
  contrasenaNueva: 'newPassword',
} as const satisfies Record<string, TextInputProps['textContentType']>;

export const ACCESIBILIDAD = {
  casilla: 'checkbox',
  boton: 'button',
  encabezado: 'header',
} as const;

export const REGION_VIVA = {
  educada: 'polite',
} as const;

export const VARIANTE = {
  primario: 'primario',
  secundario: 'secundario',
  texto: 'texto',
  danger: 'danger',
} as const satisfies Record<string, VarianteBoton>;

export const TIPO_BANNER = {
  error: 'error',
  aviso: 'aviso',
} as const satisfies Record<string, TipoBanner>;

/** Nombres de iconos usados (evita literales técnicos en JSX). */
export const ICONOS = {
  marca: 'checkmark',
  /** Icono de la marca en las pantallas de autenticación (rediseño §7). */
  brujula: 'compass-outline',
  /** Avatar del perfil (rediseño §7). */
  persona: 'person-outline',
} as const;

/** Secciones informativas del menú de Cuenta (UI-01). */
export const TEMAS_INFO = {
  guardados: 'guardados',
  ayuda: 'ayuda',
  cuenta: 'cuenta',
  acerca: 'acerca',
} as const;

export type TemaInfo = (typeof TEMAS_INFO)[keyof typeof TEMAS_INFO];

/** Identificadores estables para las pruebas de pantalla. */
export const TESTID = {
  loginCorreo: 'login-correo',
  loginPassword: 'login-password',
  loginMostrarContrasena: 'login-mostrar-contrasena',
  loginError: 'login-error',
  loginEnviar: 'login-enviar',
  registroNombre: 'registro-nombre',
  registroCorreo: 'registro-correo',
  registroPassword: 'registro-password',
  registroMostrarContrasena: 'registro-mostrar-contrasena',
  registroAceptaAviso: 'registro-acepta-aviso',
  registroError: 'registro-error',
  registroEnviar: 'registro-enviar',
  perfilCerrarSesion: 'perfil-cerrar-sesion',
  perfilEditar: 'perfil-editar',
  perfilNombre: 'perfil-nombre',
  perfilGuardar: 'perfil-guardar',
  perfilAviso: 'perfil-aviso',
  sesionCargando: 'sesion-cargando',
} as const;

/** Campos validables de los formularios de acceso. */
export type CampoAuth = 'nombre' | 'correo' | 'password' | 'aceptaAviso';

/** Errores por campo; la ausencia de clave significa "sin error". */
export type ErroresFormulario = Partial<Record<CampoAuth, string>>;

export interface ValoresLogin {
  correo: string;
  password: string;
}

export interface ValoresRegistro extends ValoresLogin {
  nombre: string;
  aceptaAviso: boolean;
}

export interface ErroresLogin {
  correo?: string;
  password?: string;
}

export interface ErroresRegistro extends ErroresLogin {
  nombre?: string;
  aceptaAviso?: string;
}
