/**
 * Enums compartidos. Los valores coinciden 1:1 con los tipos ENUM de PostgreSQL
 * creados por la migración Base (DB-01): rol_usuario, estado_cuenta, estado_ruta,
 * tipo_ruta, plan_suscripcion y estado_suscripcion. No modificarlos sin una
 * migración.
 */

/** Roles de usuario (tabla `usuario.roles`, jerarquía en 01 §4). */
export enum Rol {
  Explorador = 'explorador',
  Creador = 'creador',
  Anfitrion = 'anfitrion',
  Institucional = 'institucional',
  Admin = 'admin',
}

/** Estado de una cuenta de usuario (tabla `usuario.estado`, DB-01). */
export enum EstadoCuenta {
  Activa = 'activa',
  Suspendida = 'suspendida',
  Bloqueada = 'bloqueada',
}

/** Estados del ciclo de vida de una ruta (Tabla 26). */
export enum EstadoRuta {
  Borrador = 'borrador',
  Validada = 'validada',
  Publicada = 'publicada',
}

/** Tipo de ruta: Original (admin) o comunitaria (creadores). */
export enum TipoRuta {
  Original = 'original',
  Comunitaria = 'comunitaria',
}

/** Plan de suscripción de un negocio. */
export enum PlanSuscripcion {
  Gratuito = 'gratuito',
  Premium = 'premium',
}

/** Estado de la suscripción de un negocio. */
export enum EstadoSuscripcion {
  Pendiente = 'pendiente',
  Activa = 'activa',
  Vencida = 'vencida',
  Cancelada = 'cancelada',
}
