/** Payloads de sync offline (CONTRATO_API_REST §4.5; detalle en CONTRATO_WS_SYNC_TOTP §1). */

export type EstadoOperacionSync = 'ok' | 'duplicada' | 'rechazada';

/** Una operación en cola enviada por el cliente (≤ 100 por request). */
export interface OperacionSync {
  opId: string;
  tipo: string;
  datos: Record<string, unknown>;
  /** ISO 8601; el servidor usa esta hora, no la de recepción. */
  ocurridoEn: string;
}

/** Resultado por operación (mismo orden que el request). */
export interface ResultadoSync {
  opId: string;
  estado: EstadoOperacionSync;
  motivo?: string;
  resultado?: Record<string, unknown>;
}

/** 200 de POST /sync. */
export interface RespuestaSync {
  resultados: ResultadoSync[];
}
