/** Tipos transversales de la API (errores, paginación, geografía). */

/** Detalle de un error de validación 400 (CONTRATO_API_REST §1). */
export interface DetalleError {
  campo: string;
  mensaje: string;
}

/** Cuerpo de error homogéneo (CONTRATO_API_REST §1). */
export interface RespuestaError {
  statusCode: number;
  codigo: string;
  mensaje: string;
  requestId: string;
  detalles?: DetalleError[];
}

/** Meta de paginación (01 §4: page ≥ 1, limit 1–50). */
export interface MetaPaginacion {
  page: number;
  limit: number;
  total: number;
}

/** Lista paginada estándar. */
export interface RespuestaPaginada<T> {
  data: T[];
  meta: MetaPaginacion;
}

/** Coordenadas en JSON: { lat, lng }. En BD es geometry(Point,4326) con lng primero. */
export interface PuntoGeo {
  lat: number;
  lng: number;
}
