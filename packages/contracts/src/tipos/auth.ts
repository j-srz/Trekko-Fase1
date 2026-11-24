/** Payloads de autenticación y perfil (CONTRATO_API_REST §4.1). */
import { Rol } from '../enums';

/** POST /auth/register */
export interface RegistroPeticion {
  /** 2–80 caracteres. */
  nombre: string;
  correo: string;
  /** 8–72 bytes. */
  password: string;
  /** Debe ser exactamente true. */
  aceptaAviso: true;
}

/** POST /auth/login */
export interface LoginPeticion {
  correo: string;
  password: string;
}

/** POST /auth/refresh y POST /auth/logout */
export interface RefreshPeticion {
  /** Token opaco (no JWT). */
  refreshToken: string;
}

/** PATCH /perfil (solo el nombre visible). */
export interface ActualizarPerfilPeticion {
  /** 2–80 caracteres. */
  nombre: string;
}

/** POST /perfil/modo (solo roles que el usuario ya posee). */
export interface CambioModoPeticion {
  modo: Rol;
}

/**
 * Claims del access token (CONTRATO_API_REST §4.1):
 * `{ sub, roles, modo, iat, exp }`.
 */
export interface PayloadAccessToken {
  /** id del usuario. */
  sub: string;
  roles: Rol[];
  modo: Rol;
  iat?: number;
  exp?: number;
}

/** Usuario visible en respuestas de auth y perfil. */
export interface UsuarioResumen {
  id: string;
  nombre: string;
  correo: string;
  roles: Rol[];
  modoActivo: Rol;
  perfilVerificado: boolean;
}

/** Par de tokens entregado en register/login/refresh. */
export interface TokensAcceso {
  accessToken: string;
  refreshToken: string;
  /** ISO 8601; el access dura 15 min (JWT_ACCESS_TTL=900). */
  accessExpiraEn: string;
}

/** 201 de register; 200 de login y refresh. */
export interface RespuestaAuth {
  usuario: UsuarioResumen;
  tokens: TokensAcceso;
}
