/** Payloads de catálogo y POIs (CONTRATO_API_REST §4.2). */
import { PuntoGeo } from './comunes';

/** Rango [apertura, cierre] en "HH:mm". "24:00" admite cierre de medianoche. */
export type RangoHorario = [string, string];

/**
 * Horario semanal. [] = cerrado ese día. 24 h = [["00:00","24:00"]].
 * `excepciones` indexa por fecha "YYYY-MM-DD".
 */
export interface Horario {
  lun: RangoHorario[];
  mar: RangoHorario[];
  mie: RangoHorario[];
  jue: RangoHorario[];
  vie: RangoHorario[];
  sab: RangoHorario[];
  dom: RangoHorario[];
  excepciones?: Record<string, RangoHorario[]>;
}

/** Categoría embebida en un POI. */
export interface CategoriaRef {
  id: number;
  slug: string;
  nombre: string;
}

/** Enlaces de contacto directo que la app abre con un toque. */
export interface EnlacesPoi {
  /** https://wa.me/… */
  whatsapp?: string;
  /** tel:… */
  llamada?: string;
}

/** Origen del contacto mostrado en una ficha (OLA-1). */
export type OrigenContactoPoi = 'lugar' | 'negocio';

/** Tipo de una ficha publicable (modelo final de Ola 2–4). */
export type TipoFichaPublica = 'lugar' | 'evento' | 'actividad' | 'servicio';

/**
 * Resumen de una ficha del modelo final (OLA-4-B1).
 *
 * Es el contrato hacia el que convergen los listados. `PoiResumen` sigue
 * existiendo como alias compatible de un `lugar` mientras la app móvil termina
 * su migración a v4; está deprecado.
 */
export interface FichaResumen {
  id: string;
  tipo: TipoFichaPublica;
  nombre: string;
  categoria: CategoriaRef;
  destinoId: number;
  /** true = dato sintético/de demostración; la UI lo marca. */
  esEjemplo: boolean;
  puntuacionVisible: number | null;
  numResenas: number;
  imagenUrl?: string | null;
  enlaces: EnlacesPoi;
}

/**
 * POI tal como aparece en listados, búsquedas y el mapa.
 *
 * @deprecated Usar `FichaResumen` con `tipo = 'lugar'` (OLA-4). Se mantiene
 * una versión más por compatibilidad con la app móvil v3.
 */
export interface PoiResumen {
  id: string;
  nombre: string;
  categoria: CategoriaRef;
  municipioId: number;
  /** Destino turístico al que pertenece (OLA-1). */
  destinoId: number;
  ubicacion: PuntoGeo;
  costoPromedio: number;
  /** Solo cuando la consulta se hace desde una ubicación. */
  distanciaM?: number;
  abiertoAhora: boolean | null;
  destacado: boolean;
  /** true = dato sintético/de demostración; la UI lo marca. */
  esEjemplo: boolean;
  puntuacionVisible: number | null;
  numResenas: number;
  /** Primera foto real; null si no hay portada. */
  imagenUrl?: string | null;
  enlaces: EnlacesPoi;
}

/**
 * Forma mínima de una reseña pública para Fase 1, donde PoiDetalle.resenas
 * siempre llega { total: 0, items: [] }. La forma completa se define en
 * BACK-08 (docs/DECISIONES.md, B0101-13).
 */
export interface ResenaPublica {
  id: string;
}

/** Datos de contacto completos de un POI. */
export interface ContactoPoi {
  telefono?: string;
  whatsapp?: string;
  sitioWeb?: string;
}

/** Negocio dueño de un POI, cuando existe. */
export interface NegocioRef {
  id: string;
  nombre: string;
  verificado: boolean;
}

/**
 * GET /pois/:id
 *
 * @deprecated Usar `FichaDetalle` (OLA-4-B1); se mantiene una versión más.
 */
export interface PoiDetalle extends PoiResumen {
  descripcion: string;
  direccion: string;
  horario: Horario;
  contacto: ContactoPoi;
  /** De dónde salió el contacto mostrado; null si no hay ninguno. */
  contactoOrigen: OrigenContactoPoi | null;
  fotos: string[];
  duracionVisitaMin: number;
  puntoSeguro: boolean;
  negocio: NegocioRef | null;
  resenas: { total: number; items: ResenaPublica[] };
}

/**
 * Elemento del listado delta `GET /pois?actualizadoDesde=…` (E-10).
 *
 * El contrato original solo define `PoiResumen`, que no permite saber si un
 * POI sigue activo ni desde qué marca continuar la sincronización. Estos dos
 * campos son exclusivos de E-10 (decisión B0103-01).
 */
export interface PoiDelta extends PoiResumen {
  /** false = dado de baja lógica; el cliente debe borrarlo de su caché. */
  activo: boolean;
  /** ISO 8601 de `updated_at`; el cliente avanza su marca con el máximo. */
  actualizadoEn: string;
  /** Presente en E-10 ampliado; opcional para convivir con servidores anteriores. */
  horario?: Horario | null;
  /** Presente en E-10 ampliado; opcional para convivir con servidores anteriores. */
  duracionVisitaMin?: number | null;
}

/** Tipo de gasto de una categoría (`ck_categoria_tipo_gasto` de DB-02). */
export type TipoGastoCategoria =
  | 'comida'
  | 'hospedaje'
  | 'acceso'
  | 'compra'
  | 'actividad'
  | 'otro';

/** GET /categorias (E-11). */
export interface CategoriaPublica {
  id: number;
  slug: string;
  nombre: string;
  tipoGasto: TipoGastoCategoria;
  icono: string | null;
}

/** GET /municipios (E-11). */
export interface MunicipioPublico {
  id: number;
  clave: string;
  nombre: string;
  esPuebloMagico: boolean;
  /** Centroide oficial del municipio, para centrar mapas. */
  centroide: PuntoGeo;
}

/**
 * POI con los datos que necesitan otros módulos (BACK-04: rutas e
 * itinerarios). Incluye inactivos para que el consumidor pueda decidir.
 */
export interface PoiCatalogo {
  id: string;
  nombre: string;
  categoriaId: number;
  categoriaSlug: string;
  /** Tipo de gasto de la categoría (desglose de itinerarios). */
  tipoGasto: TipoGastoCategoria;
  municipioId: number;
  ubicacion: PuntoGeo;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
  puntoSeguro: boolean;
  /** Puntuación visible para el generador; `null` sin reseñas ponderables. */
  puntuacionVisible: number | null;
  activo: boolean;
  negocioId: string | null;
}

/** Entrada de `CatalogoService.actualizarPuntuacion` (evento de reseñas). */
export interface PuntuacionPoiPeticion {
  numResenas: number;
  /** 0–5. */
  calificacionPromedio: number;
  /** 0–5; null mientras no haya reseñas ponderables. */
  puntuacionVisible: number | null;
}

/** Entrada de `CatalogoService.alternativasCercanas` (BACK-04). */
export interface AlternativasCercanasPeticion {
  categoriaId?: number;
  radioM: number;
  limite: number;
}
