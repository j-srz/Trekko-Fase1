import type {
  Horario,
  AmbienteItinerario,
  ItinerarioPropuesta,
  MedioTransporteItinerario,
  ModoTransporteItinerario,
  ParametrosItinerario,
  TipoGastoCategoria,
} from '@trekko/contracts';

/**
 * Tipos del núcleo del generador (BACK-04 §5).
 *
 * El paquete no conoce Nest, Node ni React: todos sus tipos son estructurales
 * y las constantes llegan por `config`. `PoiCandidato` es el subconjunto de
 * `PoiCatalogo` que el algoritmo necesita.
 */
export interface PoiCandidato {
  id: string;
  nombre: string;
  categoriaSlug: string;
  tipoGasto: TipoGastoCategoria;
  lat: number;
  lng: number;
  /** Costo de referencia del POI en MXN. */
  costo: number;
  duracionVisitaMin: number;
  horario: Horario;
  /** `null` mientras no haya reseñas ponderables. */
  puntuacionVisible: number | null;
}

/** Preferencias del usuario, ya validadas por el DTO de E-12. */
export interface PreferenciasItinerario {
  /**
   * Necesario para devolver `parametros` con la forma del contrato §4.3.
   * La spec de §5 no lo lista en `prefs`; se documenta como decisión BACK04-02.
   */
  municipioId: number;
  /** YYYY-MM-DD. */
  fecha: string;
  /** Duración disponible por día, en minutos (1–14 h). */
  duracionMin: number;
  presupuestoMxn: number;
  /** Slugs de categoría; vacío = todas. */
  intereses: string[];
  /** HH:mm. */
  horaInicio: string;
  incluirHospedaje: boolean;
  permitirDividirDias: boolean;
  ambiente?: AmbienteItinerario;
  /** Modo de Ola 3; gana sobre `medioTransporte` si llegan ambos. */
  modoTransporte?: ModoTransporteItinerario;
  /** @deprecated `a_pie` se mapea a `caminando`. */
  medioTransporte?: MedioTransporteItinerario;
}

export interface PesosItinerario {
  interes: number;
  calificacion: number;
  costo: number;
}

/** Modo interno del generador (incluye el respaldo legacy `publico`). */
export type ModoTramo = ModoTransporteItinerario | 'publico';

/** Tramo de ruteo real (`traslado`) o respaldo. */
export interface TramoRuteo {
  distanciaM: number;
  duracionS: number;
  /** Trazo codificado, solo cuando el worker ya lo calculó. */
  polyline?: string | null;
}

/**
 * Función pura que entrega la matriz real al generador. Debe devolver `null`
 * cuando no haya fila vigente para ese par/modo (el núcleo usa el respaldo).
 * El API la construye con una sola consulta a `traslado`; el móvil puede no
 * pasarla y trabajar con el respaldo.
 */
export type ObtenerTramo = (
  origenId: string,
  destinoId: string,
  modo: ModoTramo,
) => TramoRuteo | null;

export interface ConfigItinerario {
  tarifaKm: number;
  velocidadKmh: number;
  /**
   * @deprecated Factor de línea recta de BACK-04. Se conserva por
   * compatibilidad: si está presente, gana sobre `factorSinuosidad`.
   */
  factorRuta?: number;
  /** Factor de línea recta del respaldo (Ola 3). */
  factorSinuosidad?: number;
  /** Holgura sobre la duración de ruteo (Ola 3). */
  factorDuracionRuteo?: number;
  /** Minutos de holgura por parada (Ola 3); 0 por defecto. */
  bufferParadaMin?: number;
  pesos: PesosItinerario;
  /** Calificación media usada cuando un POI no tiene puntuación visible. */
  mediaGlobalC: number;
}

export interface EntradaGenerador {
  prefs: PreferenciasItinerario;
  candidatos: PoiCandidato[];
  config: ConfigItinerario;
  /** Matriz real opcional; sin ella se usa el respaldo haversine. */
  obtenerTramo?: ObtenerTramo;
}

/**
 * Resultado del núcleo. `origen` y `datosActualizadosA` los fija quien llama
 * (servidor o app), tal como pide §5.
 */
export type ItinerarioPropuestaNucleo = Omit<
  ItinerarioPropuesta,
  'origen' | 'datosActualizadosA'
>;

/** `parametros` tal como los devuelve el núcleo (sin campos del servidor). */
export type ParametrosGenerados = ParametrosItinerario;
