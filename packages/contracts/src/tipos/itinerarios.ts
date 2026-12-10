/** Payloads de itinerarios (CONTRATO_API_REST §4.3). */

export type AmbienteItinerario = 'combinado' | 'aire_libre' | 'bajo_techo';

/**
 * Modo de transporte de Ola 3 (C1). Se resuelve contra la matriz `traslado`
 * cuando existe; `publico` queda como respaldo legacy sin matriz.
 */
export type ModoTransporteItinerario = 'auto' | 'caminando' | 'bicicleta';

/** @deprecated Sustituido por `modoTransporte` (se sigue aceptando). */
export type MedioTransporteItinerario = 'auto' | 'publico' | 'a_pie';

/** Parámetros aceptados por POST /itinerarios/generar. */
export interface ParametrosItinerario {
  municipioId: number;
  /** YYYY-MM-DD. */
  fecha: string;
  /** 1–14. */
  duracionHoras: number;
  presupuestoMxn: number;
  /** Slugs de categorías de interés. */
  intereses: string[];
  incluirHospedaje?: boolean;
  permitirDividirDias?: boolean;
  /** HH:mm; por defecto "09:00". */
  horaInicio?: string;
  ambiente?: AmbienteItinerario;
  /**
   * Modo de Ola 3. Si llega junto con `medioTransporte`, este último se
   * ignora.
   */
  modoTransporte?: ModoTransporteItinerario;
  /** @deprecated Usar `modoTransporte`; `a_pie` se mapea a `caminando`. */
  medioTransporte?: MedioTransporteItinerario;
}

/** Costo, distancia y tiempo del traslado hacia una parada; null en la primera. */
export interface TrasladoParada {
  km: number;
  min: number;
  costoMxn: number;
  /** Distancia en metros (Ola 3); aditivo, `km` se conserva. */
  m?: number;
  /** `true` si la duración/distancia vino del respaldo y no de `traslado`. */
  estimado?: boolean;
  /** Trazo codificado del par (perfil elegido), si el worker ya lo calculó. */
  polyline?: string;
}

/** Una parada del itinerario propuesto. */
export interface Parada {
  orden: number;
  poiId: string;
  nombre: string;
  categoriaSlug: string;
  /** HH:mm. */
  horaLlegada: string;
  duracionVisitaMin: number;
  costoMxn: number;
  traslado: TrasladoParada | null;
}

export interface DiaItinerario {
  dia: number;
  /** YYYY-MM-DD. */
  fecha: string;
  paradas: Parada[];
}

export type CodigoAdvertencia =
  | 'PRESUPUESTO_EXCEDIDO'
  | 'DURACION_EXCEDIDA'
  | 'PRESUPUESTO_LIMITADO'
  | 'DURACION_LIMITADA'
  | 'SIN_CANDIDATOS'
  | 'POI_CERRADO_OMITIDO';

export interface AdvertenciaItinerario {
  codigo: CodigoAdvertencia;
  mensaje: string;
}

export type TipoSugerencia = 'ALTERNATIVA_ECONOMICA' | 'DIVIDIR_DOS_DIAS';

export interface SugerenciaItinerario {
  tipo: TipoSugerencia;
  mensaje: string;
  poiId?: string;
}

/** Desglose de costos por rubro, en MXN. */
export interface DesgloseCostos {
  accesos: number;
  comida: number;
  compras: number;
  hospedaje: number;
  traslados: number;
}

/** Respuesta de POST /itinerarios/generar. */
export interface ItinerarioPropuesta {
  parametros: ParametrosItinerario;
  dias: DiaItinerario[];
  costoTotalMxn: number;
  duracionTotalMin: number;
  /** Suma de los traslados entre paradas, en metros (Ola 3, aditivo). */
  distanciaTotalM?: number;
  desglose: DesgloseCostos;
  dentroDePresupuesto: boolean;
  advertencias: AdvertenciaItinerario[];
  sugerencias: SugerenciaItinerario[];
  origen: 'servidor' | 'local';
  datosActualizadosA?: string;
}

/** POST /itinerarios (guardar; idempotente por opId). */
export interface GuardarItinerarioPeticion {
  opId: string;
  titulo?: string;
  propuesta: ItinerarioPropuesta;
}

/** 201 de POST /itinerarios. */
export interface ItinerarioGuardado extends ItinerarioPropuesta {
  id: string;
  titulo?: string;
  creadoEn: string;
  /** Presente cuando el itinerario se creó desde una ruta (E-19). */
  origenRutaId?: string;
}
