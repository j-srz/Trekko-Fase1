/**
 * Contratos de la ontología de Ola 2 (E-47…E-51, E-54, E-55):
 * prestador, lugar, servicio, actividad, tarifa, media y contacto heredado.
 *
 * Los `text` con CHECK del esquema se modelan como uniones de cadenas para no
 * agregar enums runtime a `packages/contracts`.
 */
import type { PuntoGeo } from './comunes';
import type { Horario } from './pois';

/** Estados de publicación de una `ficha` (03_MODELO_DE_DATOS §4.2). */
export type EstadoPublicacion = 'borrador' | 'en_revision' | 'publicado' | 'oculto';

/** Estados de `servicio`/`actividad` (sin `en_revision`). */
export type EstadoOferta = 'borrador' | 'publicado' | 'oculto';

/** `servicio.clase` (migración ServiciosActividadesTarifas). */
export type ClaseServicio =
  | 'guia'
  | 'tour'
  | 'taller'
  | 'renta'
  | 'transporte'
  | 'fotografia';

/** `servicio.modalidad`. */
export type ModalidadServicio =
  | 'en_sitio'
  | 'punto_encuentro'
  | 'a_domicilio'
  | 'zona';

/** `servicio.unidad_precio`/`tarifa.unidad`. */
export type UnidadPrecio = 'persona' | 'vehiculo' | 'grupo';

/** `actividad.modo`. */
export type ModoActividad = 'autoguiada' | 'con_prestador';

/** `actividad.dificultad`. */
export type DificultadActividad = 'baja' | 'media' | 'alta';

/** `tarifa.tipo_persona` (slugs ASCII, decisión OLA2B3-02). */
export type TipoPersonaTarifa =
  | 'adulto'
  | 'nino'
  | 'estudiante'
  | 'inapam'
  | 'general';

/** Nivel del que se heredó el contacto (`ficha → negocio → prestador`). */
export type OrigenContactoFicha = 'ficha' | 'negocio' | 'prestador';

/**
 * Contacto de una ficha. Es un superconjunto de `ContactoPoi`: añade
 * `instagram` y `correoContacto` para poder heredar del prestador.
 */
export interface ContactoFicha {
  telefono?: string;
  whatsapp?: string;
  sitioWeb?: string;
  instagram?: string;
  correoContacto?: string;
}

/** Resultado de resolver el contacto con herencia por nivel. */
export interface ContactoHeredado {
  contacto: ContactoFicha;
  contactoOrigen: OrigenContactoFicha | null;
}

/** Área de cobertura GeoJSON (solo servicios móviles). */
export interface AreaCoberturaGeoJson {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

/** POST /negocios/:id/lugares y PATCH /lugares/:id. */
export interface CrearLugarPeticion {
  nombre: string;
  descripcion?: string;
  categoriaSlug: string;
  municipioId: number;
  destinoId?: number;
  lat: number;
  lng: number;
  direccion?: string;
  calle?: string;
  numExterior?: string;
  numInterior?: string;
  colonia?: string;
  zona?: string;
  localidad?: string;
  codigoPostal?: string;
  referencias?: string;
  costoPromedio?: number;
  duracionVisitaMin?: number;
  horario?: Horario;
  telefono?: string;
  whatsapp?: string;
  sitioWeb?: string;
  instagram?: string;
  fotos?: string[];
  puntoSeguro?: boolean;
  esEjemplo?: boolean;
  /** `publicado` (por defecto) u `oculto`; no se crea en borrador. */
  estado?: 'publicado' | 'oculto';
}

/** PATCH /lugares/:id: todos los campos son opcionales. */
export type ActualizarLugarPeticion = Omit<
  Partial<CrearLugarPeticion>,
  'estado'
> & {
  activo?: boolean;
  /** Estado de la ficha (`borrador` → no visible públicamente). */
  estado?: EstadoPublicacion;
};

/** Lugar (ficha de tipo `lugar`) tal como lo devuelven los endpoints de B5. */
export interface Lugar extends ContactoHeredado {
  id: string;
  negocioId: string | null;
  nombre: string;
  descripcion: string | null;
  categoria: { id: number; slug: string; nombre: string };
  municipioId: number;
  destinoId: number;
  ubicacion: PuntoGeo;
  direccion: string | null;
  calle: string | null;
  numExterior: string | null;
  numInterior: string | null;
  colonia: string | null;
  zona: string | null;
  localidad: string | null;
  codigoPostal: string | null;
  referencias: string | null;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
  telefono: string | null;
  whatsapp: string | null;
  sitioWeb: string | null;
  instagram: string | null;
  fotos: string[];
  puntoSeguro: boolean;
  esEjemplo: boolean;
  estado: EstadoPublicacion;
  creadoEn: string;
  actualizadoEn: string;
}

/** POST /servicios (E-49). */
export interface CrearServicioPeticion {
  /**
   * Solo admin puede indicar un prestador distinto del propio. Para el dueño
   * se resuelve desde el token.
   */
  prestadorId?: string;
  lugarId?: string | null;
  nombre: string;
  clase: ClaseServicio;
  modalidad: ModalidadServicio;
  puntoEncuentro?: PuntoGeo | null;
  areaCobertura?: AreaCoberturaGeoJson | null;
  descripcion?: string;
  categoriaSlug?: string;
  destinoId?: number;
  duracionMin?: number | null;
  duracionMax?: number | null;
  precio?: number | null;
  unidadPrecio?: UnidadPrecio | null;
  capacidad?: number | null;
  idiomas?: string[];
  incluye?: string[];
  requiereReserva?: boolean;
  horario?: Horario | null;
  temporada?: string | null;
  estado?: EstadoOferta;
  esEjemplo?: boolean;
  telefono?: string;
  whatsapp?: string;
  sitioWeb?: string;
  instagram?: string;
}

/** PATCH /servicios/:id. */
export type ActualizarServicioPeticion = Omit<
  Partial<CrearServicioPeticion>,
  'prestadorId'
>;

/** Resumen de un servicio publicado (E-56 y listados). */
export interface ServicioResumen {
  id: string;
  prestadorId: string;
  lugarId: string | null;
  nombre: string;
  clase: ClaseServicio;
  modalidad: ModalidadServicio;
  precio: number | null;
  unidadPrecio: UnidadPrecio | null;
  duracionMin: number | null;
  estado: EstadoOferta;
  esEjemplo: boolean;
}

/** Servicio completo (E-49). */
export interface Servicio extends ServicioResumen, ContactoHeredado {
  descripcion: string | null;
  categoriaId: number | null;
  destinoId: number | null;
  puntoEncuentro: PuntoGeo | null;
  areaCobertura: AreaCoberturaGeoJson | null;
  duracionMax: number | null;
  capacidad: number | null;
  idiomas: string[];
  incluye: string[];
  requiereReserva: boolean;
  horario: Horario | null;
  temporada: string | null;
  telefono: string | null;
  whatsapp: string | null;
  sitioWeb: string | null;
  instagram: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

/** POST /actividades (E-50). */
export interface CrearActividadPeticion {
  lugarId?: string | null;
  servicioId?: string | null;
  nombre: string;
  modo: ModoActividad;
  sendero?: { type: 'LineString'; coordinates: number[][] } | null;
  dificultad?: DificultadActividad | null;
  descripcion?: string;
  categoriaSlug?: string;
  destinoId?: number;
  duracionMin?: number | null;
  duracionMax?: number | null;
  temporada?: string | null;
  requiereEquipo?: boolean;
  edadMin?: number | null;
  costo?: number | null;
  esRecomendacion?: boolean;
  estado?: EstadoOferta;
  esEjemplo?: boolean;
}

/** PATCH /actividades/:id. */
export type ActualizarActividadPeticion = Partial<CrearActividadPeticion>;

/** Actividad (E-50). */
export interface Actividad extends ContactoHeredado {
  id: string;
  lugarId: string | null;
  servicioId: string | null;
  nombre: string;
  modo: ModoActividad;
  sendero: { type: 'LineString'; coordinates: number[][] } | null;
  dificultad: DificultadActividad | null;
  descripcion: string | null;
  categoriaId: number | null;
  destinoId: number | null;
  duracionMin: number | null;
  duracionMax: number | null;
  temporada: string | null;
  requiereEquipo: boolean;
  edadMin: number | null;
  costo: number | null;
  esRecomendacion: boolean;
  estado: EstadoOferta;
  esEjemplo: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

/** POST /fichas/:id/tarifas (E-51). */
export interface CrearTarifaPeticion {
  nombre: string;
  tipoPersona: TipoPersonaTarifa;
  precio: number;
  moneda?: string;
  unidad?: UnidadPrecio;
  condiciones?: string;
  vigenciaInicio?: string;
  vigenciaFin?: string;
  esBase?: boolean;
}

/** PATCH /tarifas/:id. */
export type ActualizarTarifaPeticion = Partial<CrearTarifaPeticion>;

/** Tarifa de una ficha (varios boletos; una sola base). */
export interface Tarifa {
  id: string;
  fichaId: string;
  nombre: string;
  tipoPersona: TipoPersonaTarifa;
  precio: number;
  moneda: string;
  unidad: UnidadPrecio;
  condiciones: string | null;
  vigenciaInicio: string | null;
  vigenciaFin: string | null;
  esBase: boolean;
}

/** POST /media (E-54). */
export interface CrearMediaPeticion {
  fichaId?: string;
  poiId?: string;
  url: string;
  miniaturaUrl?: string;
  alt?: string;
  credito?: string;
  orden?: number;
  esPortada?: boolean;
}

/** Media asociada a una ficha o POI (E-54). */
export interface Media {
  id: string;
  fichaId: string | null;
  poiId: string | null;
  url: string;
  miniaturaUrl: string | null;
  alt: string | null;
  credito: string | null;
  orden: number;
  esPortada: boolean;
  creadoEn: string;
}

/** Ficha tal como la lista el panel interno (`GET /admin/fichas`). */
export interface FichaAdmin {
  id: string;
  tipo: 'lugar' | 'evento' | 'actividad' | 'servicio';
  nombre: string;
  estado: EstadoPublicacion;
  esEjemplo: boolean;
  categoriaId: number | null;
  categoriaSlug: string | null;
  destinoId: number | null;
  precioMin: number | null;
  precioMax: number | null;
  unidadPrecio: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

/**
 * `GET /fichas/:id` (soporte de B5): ficha genérica con contacto heredado y el
 * subtipo correspondiente. Permite comprobar que un lugar, servicio o
 * actividad recién creado ya es visible.
 */
export interface FichaDetalle {
  id: string;
  tipo: 'lugar' | 'evento' | 'actividad' | 'servicio';
  nombre: string;
  estado: EstadoPublicacion;
  esEjemplo: boolean;
  contacto: ContactoFicha;
  contactoOrigen: OrigenContactoFicha | null;
  /** Fotos de la ficha, ordenadas por portada y `orden` (OLA-2-B5). */
  media: Media[];
  lugar?: Lugar;
  servicio?: Servicio;
  actividad?: Actividad;
}
