/**
 * Gestor de la transacción abierta por `SyncService` para UNA operación.
 *
 * Se declara de forma estructural (solo `query`) para que los servicios de
 * negocio puedan recibirlo sin importar TypeORM fuera de `repositories/`
 * (regla de fronteras `sql-only-in-repositories`). Un `EntityManager`
 * transaccional de TypeORM satisface esta interfaz.
 */
export interface GestorTransaccional {
  query<T = unknown>(sql: string, parametros?: unknown[]): Promise<T>;
}

/** Datos de contexto que acompañan a cada operación del lote. */
export interface ContextoSync {
  /** Tipo de la operación (`itinerario.guardar`, …). */
  tipo: string;
  /** `opId` de la operación; se propaga como clave de idempotencia. */
  opId: string;
  /** Hora de negocio enviada por el cliente (nunca la de recepción). */
  ocurridoEn: Date;
  /** Transacción exclusiva de esta operación. */
  manager: GestorTransaccional;
}

/** Resultado que el handler devuelve al cliente dentro de `resultado`. */
export type ResultadoHandlerSync = Record<string, unknown>;

/**
 * Contrato que implementa cada handler registrado con `@SyncHandler`
 * (BACK-06 §4). `SyncService` no conoce la lógica de negocio.
 */
export interface SyncHandler {
  ejecutar(
    usuarioId: string,
    datos: Record<string, unknown>,
    ctx: ContextoSync,
  ): Promise<ResultadoHandlerSync>;
}
