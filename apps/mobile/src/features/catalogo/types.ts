/**
 * Tipos y constantes de UI del catálogo (FRONT-04).
 *
 * `PoiVista` es el modelo que consumen hooks y componentes: desacopla la UI del
 * modelo de WatermelonDB y de la respuesta del API. Las constantes existen para
 * no escribir cadenas literales en JSX (`react/jsx-no-literals`, F0101-11).
 */
import type { ContactoPoi, EnlacesPoi, Horario, NegocioRef, OrigenContactoPoi } from '@trekko/contracts';

import { cadenas } from '@/core/i18n/es';
import type { TipoBanner, VarianteBoton } from '@/shared/ui';

/** POI tal como lo pinta la app (resumen + detalle cacheado opcional). */
export interface PoiVista {
  id: string;
  /** OLA-4-B2: tipo de ficha (lugar, evento, actividad, servicio). */
  tipo: 'lugar' | 'evento' | 'actividad' | 'servicio';
  nombre: string;
  categoria: { id: number; slug: string; nombre: string };
  municipioId: number;
  destinoId: number | null;
  ubicacion: { lat: number; lng: number };
  costoPromedio: number;
  destacado: boolean;
  esEjemplo: boolean;
  puntuacionVisible: number | null;
  numResenas: number;
  enlaces: EnlacesPoi;
  descripcion: string | null;
  direccion: string | null;
  horario: Horario | null;
  contacto: ContactoPoi | null;
  contactoOrigen: OrigenContactoPoi | null;
  fotos: string[];
  duracionVisitaMin: number | null;
  puntoSeguro: boolean | null;
  negocio: NegocioRef | null;
}

/** Tipos del directorio (OLA-4-B2). `todos` no filtra. */
export type TipoDirectorio = 'todos' | 'lugar' | 'actividad' | 'servicio';

/** Filtros de Inicio; todos operan sobre la caché local. */
export interface FiltrosPoi {
  q: string;
  categorias: string[];
  costoMax: number | null;
  municipioId: number | null;
  tiempoMaxMin: number | null;
  tipo: TipoDirectorio;
}

export const FILTROS_INICIALES: FiltrosPoi = {
  q: '',
  categorias: [],
  costoMax: null,
  municipioId: null,
  tiempoMaxMin: null,
  tipo: 'todos',
};

/** Chips de tipo del directorio (OLA-4-B2). */
export const TIPOS_DIRECTORIO: {
  valor: TipoDirectorio;
  etiqueta: string;
  testID: string;
}[] = [
  { valor: 'todos', etiqueta: cadenas.catalogo.filtros.todos, testID: 'filtro-tipo-todos' },
  { valor: 'lugar', etiqueta: cadenas.catalogo.filtros.lugares, testID: 'filtro-tipo-lugar' },
  {
    valor: 'actividad',
    etiqueta: cadenas.catalogo.filtros.actividades,
    testID: 'filtro-tipo-actividad',
  },
  {
    valor: 'servicio',
    etiqueta: cadenas.catalogo.filtros.servicios,
    testID: 'filtro-tipo-servicio',
  },
];

export interface OpcionTiempo {
  minutos: number | null;
  etiqueta: string;
}

/** Duraciones ofrecidas por el filtro de tiempo disponible. */
export const OPCIONES_TIEMPO: readonly OpcionTiempo[] = [
  { minutos: null, etiqueta: cadenas.catalogo.filtros.sinLimite },
  { minutos: 30, etiqueta: `30 ${cadenas.catalogo.minutos}` },
  { minutos: 60, etiqueta: `60 ${cadenas.catalogo.minutos}` },
  { minutos: 120, etiqueta: `120 ${cadenas.catalogo.minutos}` },
  { minutos: 180, etiqueta: `180 ${cadenas.catalogo.minutos}` },
];

/** Roles de accesibilidad (evita literales en JSX). */
export const ROLES = {
  boton: 'button',
  encabezado: 'header',
  imagen: 'image',
  resumen: 'summary',
} as const;

export const REGION_VIVA = {
  educada: 'polite',
  asertiva: 'assertive',
} as const;

export const TECLADO = {
  numero: 'number-pad',
} as const;

/** `keyboardShouldPersistTaps` con nombre técnico (sin literales en JSX). */
export const TECLADO_LISTA = {
  persistente: 'handled',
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

/**
 * Rendimiento de la lista del directorio (FRONT-07, tarea 3). La lista puede
 * superar 300 POIs en un municipio; se renderiza por lotes y se reciclan las
 * celdas fuera de la ventana.
 */
export const RENDIMIENTO_LISTA = {
  iniciales: 12,
  lote: 12,
  ventana: 7,
  actualizacionMs: 50,
} as const;

/** Paginación visible del Directorio; los resultados siguen viniendo de la caché local. */
export const PAGINACION_DIRECTORIO = {
  iniciales: 20,
  lote: 20,
  umbral: 0.5,
} as const;

/** Plataforma con recorte de celdas fuera de pantalla (FRONT-07). */
export const PLATAFORMA_ANDROID = 'android';

export const ICONOS = {
  abierto: 'time-outline',
  cerrado: 'close-circle-outline',
  desconocido: 'help-circle-outline',
  destacado: 'star',
  ejemplo: 'information-circle-outline',
  estrella: 'star-outline',
  comoLlegar: 'navigate-outline',
  whatsapp: 'logo-whatsapp',
  llamar: 'call-outline',
  verificado: 'shield-checkmark-outline',
  puntoSeguro: 'shield-outline',
  /** Lupa del buscador (DESIGN.md §6.6). */
  buscador: 'search-outline',
  /** Botón "volver" circular de la ficha (DESIGN.md §6.2). */
  volver: 'arrow-back-outline',
  ubicacion: 'location-outline',
  mapa: 'map-outline',
  siguiente: 'chevron-forward',
} as const;

/** Tono del placeholder «sin foto» en tarjetas de ubicación (DESIGN.md §6.7). */
export const TONO_SIN_FOTO = 'neutro' as const;
export const TONO_SIN_FOTO_VERDE = 'verde' as const;

/**
 * Icono por categoría para tarjetas y placeholders sin foto (DESIGN.md §6.7).
 * Los nombres coinciden con `PRESENTACION_CATEGORIA` del mapa (FRONT-05).
 */
export const ICONO_CATEGORIA = {
  restaurante: 'restaurant-outline',
  hospedaje: 'bed-outline',
  artesania: 'color-palette-outline',
  atractivo: 'camera-outline',
  aventura: 'walk-outline',
  guia: 'people-outline',
} as const;

export const ICONO_CATEGORIA_RESPALDO = 'location-outline' as const;

/** Icono de una categoría por su slug, con respaldo genérico. */
export function iconoDeCategoria(
  slug: string,
): (typeof ICONO_CATEGORIA)[keyof typeof ICONO_CATEGORIA] | typeof ICONO_CATEGORIA_RESPALDO {
  return ICONO_CATEGORIA[slug as keyof typeof ICONO_CATEGORIA] ?? ICONO_CATEGORIA_RESPALDO;
}

/** Identificadores estables para las pruebas de pantalla. */
export const TESTID = {
  inicioLista: 'inicio-lista',
  inicioFlatList: 'inicio-flat-list',
  inicioBuscador: 'inicio-buscador',
  inicioLimpiarBusqueda: 'inicio-limpiar-busqueda',
  inicioBannerOffline: 'inicio-banner-offline',
  inicioVacio: 'inicio-vacio',
  inicioLimpiarFiltros: 'inicio-limpiar-filtros',
  tarjeta: 'poi-tarjeta',
  filtrosBoton: 'poi-filtros-boton',
  filtrosPanel: 'poi-filtros-panel',
  filtroCosto: 'poi-filtro-costo',
  filtroTodosMunicipios: 'poi-filtro-municipio-todos',
  botonWhatsapp: 'poi-contacto-whatsapp',
  botonLlamar: 'poi-contacto-llamar',
  contactoError: 'poi-contacto-error',
  ficha: 'poi-ficha',
  fichaVolver: 'poi-ficha-volver',
  fichaComoLlegar: 'poi-ficha-como-llegar',
  fichaErrorEnlace: 'poi-ficha-error-enlace',
  fichaCargando: 'poi-ficha-cargando',
  fichaVacia: 'poi-ficha-vacia',
  fichaGuardar: 'poi-ficha-guardar',
} as const;

export function testIdCategoria(slug: string): string {
  return `poi-filtro-categoria-${slug}`;
}

export function testIdMunicipio(id: number): string {
  return `poi-filtro-municipio-${id}`;
}

export function testIdTiempo(minutos: number | null): string {
  return `poi-filtro-tiempo-${minutos === null ? 'todos' : minutos}`;
}
