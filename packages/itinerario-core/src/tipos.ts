import type {
  Horario,
  AmbienteItinerario,
  ItinerarioPropuesta,
  MedioTransporteItinerario,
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
  medioTransporte?: MedioTransporteItinerario;
}

export interface PesosItinerario {
  interes: number;
  calificacion: number;
  costo: number;
}

export interface ConfigItinerario {
  tarifaKm: number;
  velocidadKmh: number;
  factorRuta: number;
  pesos: PesosItinerario;
  /** Calificación media usada cuando un POI no tiene puntuación visible. */
  mediaGlobalC: number;
}

export interface EntradaGenerador {
  prefs: PreferenciasItinerario;
  candidatos: PoiCandidato[];
  config: ConfigItinerario;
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
