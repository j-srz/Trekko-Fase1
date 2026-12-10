/**
 * Tipos y constantes de UI de fichas públicas (OLA-2-B5, móvil B).
 *
 * `FichaVista` desacopla las pantallas del contrato `FichaDetalle`: aplana el
 * subtipo (`lugar`/`servicio`/`actividad`) y deja los campos que la UI usa.
 * Las constantes evitan cadenas literales en JSX (`react/jsx-no-literals`).
 */
import type {
  AreaCoberturaGeoJson,
  ClaseServicio,
  ContactoFicha,
  DificultadActividad,
  EstadoPublicacion,
  ModalidadServicio,
  ModoActividad,
  OrigenContactoFicha,
  PuntoGeo,
  UnidadPrecio,
} from '@trekko/contracts';

import type { TipoBanner, VarianteBoton } from '@/shared/ui';

/** Ficha pública tal como la pinta la app. */
export interface FichaVista {
  id: string;
  tipo: 'lugar' | 'evento' | 'actividad' | 'servicio';
  nombre: string;
  estado: EstadoPublicacion;
  esEjemplo: boolean;
  descripcion: string | null;
  /** URLs ordenadas por portada; puede venir vacío. */
  media: string[];
  contacto: ContactoFicha;
  contactoOrigen: OrigenContactoFicha | null;
  prestadorId: string | null;
  /** Lugar asociado (servicio/actividad) o el propio id si la ficha es lugar. */
  lugarId: string | null;
  puntoEncuentro: PuntoGeo | null;
  areaCobertura: AreaCoberturaGeoJson | null;
  duracionMin: number | null;
  duracionMax: number | null;
  clase: ClaseServicio | null;
  modalidad: ModalidadServicio | null;
  unidadPrecio: UnidadPrecio | null;
  precio: number | null;
  capacidad: number | null;
  idiomas: string[];
  incluye: string[];
  requiereReserva: boolean;
  modo: ModoActividad | null;
  dificultad: DificultadActividad | null;
  requiereEquipo: boolean;
  edadMin: number | null;
  puntoSeguro: boolean;
}

/** Servicio o actividad publicados dentro de un lugar (E-49/E-50). */
export interface OfertaLugar {
  id: string;
  nombre: string;
  tipo: 'servicio' | 'actividad';
  clase: ClaseServicio | null;
  modo: ModoActividad | null;
  duracionMin: number | null;
  precio: number | null;
  esEjemplo: boolean;
}

/** Pasos del flujo «Ya estuve aquí» (check-in → reseña → aporte → fin). */
export const PASOS_EXPERIENCIA = ['checkin', 'resena', 'aporte', 'fin'] as const;

export type PasoExperiencia = (typeof PASOS_EXPERIENCIA)[number];

export const TIPO_OFERTA = {
  servicio: 'servicio',
  actividad: 'actividad',
} as const;

/** Criterios de reseña documentados en D-08 (catálogo de la migración B4). */
export const CRITERIOS_RESENA = ['precio', 'servicio', 'accesibilidad'] as const;

export type CriterioResenaSlug = (typeof CRITERIOS_RESENA)[number];

/** Tipo de aporte: `duracion` es el ejemplo del DTO de E-52. */
export const TIPO_APORTE_DURACION = 'duracion' as const;

/** Método de check-in: el esquema deja `metodo` como texto libre (OLA2B4-01). */
export const METODO_CHECKIN_MANUAL = 'manual' as const;

/**
 * Rutas tipadas de expo-router. Se usan como objeto para que `router.push`
 * valide el segmento dinámico en `tsc --noEmit`.
 */
export const RUTAS_FICHA = {
  detalle: (id: string) =>
    ({ pathname: '/ficha/[id]', params: { id } }) as const,
  experiencia: (id: string) =>
    ({ pathname: '/ficha/[id]/experiencia', params: { id } }) as const,
  prestador: (id: string) =>
    ({ pathname: '/prestador-publico/[id]', params: { id } }) as const,
  poi: (id: string) => ({ pathname: '/poi/[id]', params: { id } }) as const,
} as const;

export const ROLES = {
  boton: 'button',
  encabezado: 'header',
  resumen: 'summary',
} as const;

export const VARIANTE = {
  primario: 'primario',
  secundario: 'secundario',
  texto: 'texto',
  danger: 'danger',
} as const satisfies Record<string, VarianteBoton>;

export const TIPO_BANNER = {
  error: 'error',
  aviso: 'aviso',
} as const satisfies Record<string, TipoBanner>;

export const REDIMENSION = {
  cover: 'cover',
} as const;

/** Tonos de `Insignia` usados en las pantallas de fichas. */
export const TONO = {
  verde: 'verde',
  neutro: 'neutro',
  aviso: 'aviso',
} as const;

/** Origen de contacto cuando lo aporta el prestador. */
export const ORIGEN_CONTACTO_PRESTADOR = 'prestador' as const;

export const TECLADO = {
  numero: 'number-pad',
} as const;

export const ICONOS = {
  volver: 'arrow-back-outline',
  favorito: 'heart-outline',
  favoritoActivo: 'heart',
  ejemplo: 'information-circle-outline',
  ubicacion: 'location-outline',
  reloj: 'time-outline',
  dinero: 'cash-outline',
  estrella: 'star',
  estrellaVacia: 'star-outline',
  servicio: 'ribbon-outline',
  actividad: 'walk-outline',
  prestador: 'people-outline',
  verificado: 'shield-checkmark-outline',
  reserva: 'calendar-outline',
  incluye: 'checkmark-circle-outline',
  idiomas: 'language-outline',
  siguiente: 'chevron-forward',
} as const;

/** Identificadores estables para las pruebas. */
export const TESTID = {
  detalle: 'ficha-detalle',
  detalleVolver: 'ficha-detalle-volver',
  detalleCargando: 'ficha-detalle-cargando',
  detalleVacia: 'ficha-detalle-vacia',
  detalleError: 'ficha-detalle-error',
  detalleEjemplo: 'ficha-detalle-ejemplo',
  detallePrestador: 'ficha-detalle-prestador',
  detalleLugar: 'ficha-detalle-lugar',
  detalleVerOfertas: 'ficha-detalle-ver-ofertas',
  favorito: 'ficha-favorito',
  tarifas: 'ficha-tarifas',
  tarifa: 'ficha-tarifa',
  tarifaBase: 'ficha-tarifa-base',
  resenas: 'ficha-resenas',
  resena: 'ficha-resena',
  resenaEjemplo: 'ficha-resena-ejemplo',
  yaEstuve: 'ficha-ya-estuve',
  ofertas: 'ficha-ofertas',
  oferta: 'ficha-oferta',
  experiencia: 'ficha-experiencia',
  experienciaCheckin: 'ficha-experiencia-checkin',
  experienciaCheckinEstado: 'ficha-experiencia-checkin-estado',
  experienciaCalificacion: 'ficha-experiencia-calificacion',
  experienciaTexto: 'ficha-experiencia-texto',
  experienciaPublicar: 'ficha-experiencia-publicar',
  experienciaOmitirResena: 'ficha-experiencia-omitir-resena',
  experienciaDuracion: 'ficha-experiencia-duracion',
  experienciaAporteTexto: 'ficha-experiencia-aporte-texto',
  experienciaEnviarAporte: 'ficha-experiencia-enviar-aporte',
  experienciaOmitirAporte: 'ficha-experiencia-omitir-aporte',
  experienciaFin: 'ficha-experiencia-fin',
  experienciaOffline: 'ficha-experiencia-offline',
  experienciaError: 'ficha-experiencia-error',
  prestadorPublico: 'prestador-publico',
  prestadorPublicoCargando: 'prestador-publico-cargando',
  prestadorPublicoVacio: 'prestador-publico-vacio',
  prestadorPublicoOferta: 'prestador-publico-oferta',
} as const;

export function testIdOferta(id: string): string {
  return `${TESTID.oferta}-${id}`;
}

export function testIdResena(id: string): string {
  return `${TESTID.resena}-${id}`;
}

export function testIdTarifa(id: string): string {
  return `${TESTID.tarifa}-${id}`;
}

export function testIdCalificacion(valor: number): string {
  return `${TESTID.experienciaCalificacion}-${valor}`;
}

export function testIdCriterio(slug: string, valor: number): string {
  return `${TESTID.experienciaCalificacion}-${slug}-${valor}`;
}

export function prefijoCalificacionCriterio(slug: string): string {
  return `${TESTID.experienciaCalificacion}-${slug}`;
}

/** testID de una opción de calificación con prefijo dado. */
export function testIdOpcionCalificacion(prefijo: string, valor: number): string {
  return `${prefijo}-${valor}`;
}

export function testIdOfertaPrestador(id: string): string {
  return `${TESTID.prestadorPublicoOferta}-${id}`;
}
