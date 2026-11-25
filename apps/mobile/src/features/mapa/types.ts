/**
 * Tipos y constantes de UI del mapa (FRONT-05).
 *
 * `PoiMapa` añade la distancia calculada en cliente a `PoiVista`; `FiltrosMapa`
 * es independiente de los filtros de Inicio. Las constantes existen para no
 * escribir cadenas literales en JSX (`react/jsx-no-literals`, F0101-11).
 */
import type { CategoriaPublica, MunicipioPublico, PuntoGeo } from '@trekko/contracts';

import type { ClaveCadena } from '@/core/i18n/es';
import { colores } from '@/core/theme/tokens';
import type { PoiVista } from '@/features/catalogo/types';

/** POI listo para pintar en el mapa. */
export interface PoiMapa extends PoiVista {
  /** Metros desde la ubicación REAL del usuario; `null` si no hay ubicación. */
  distanciaM: number | null;
}

/** Origen del mapa: la ubicación del usuario o el centroide de un municipio. */
export type OrigenMapa =
  | { tipo: 'usuario'; lat: number; lng: number }
  | {
      tipo: 'municipio';
      municipioId: number;
      lat: number;
      lng: number;
      nombre: string;
    };

/** Filtros del mapa; se aplican en local y se envían a E-08. */
export interface FiltrosMapa {
  categorias: string[];
  soloAbiertos: boolean;
  /** `null` = municipio automático (ubicación o Aguascalientes). */
  municipioId: number | null;
  radioM: number;
}

export const RADIO_POR_DEFECTO_M = 5000;

/** Radios ofrecidos por los controles (el API acepta 100–50 000). */
export const RADIOS_M: readonly number[] = [1000, 5000, 10000, 25000];

export const FILTROS_MAPA_INICIALES: FiltrosMapa = {
  categorias: [],
  soloAbiertos: false,
  municipioId: null,
  radioM: RADIO_POR_DEFECTO_M,
};

/** Delta inicial del mapa (≈ 10 km de alto) centrado en el municipio. */
export const DELTA_MAPA = {
  latitud: 0.09,
  longitud: 0.09,
  usuario: 0.04,
} as const;

/** Centro de respaldo si la caché de municipios aún está vacía (Aguascalientes). */
export const CENTRO_RESPALDO: PuntoGeo = {
  lat: 21.8798228,
  lng: -102.2960467,
};

export const ROLES = {
  boton: 'button',
  encabezado: 'header',
  alerta: 'alert',
  resumen: 'summary',
} as const;

export const REGION_VIVA = {
  educada: 'polite',
} as const;

/** Valores técnicos de la ubicación (sin literales en JSX). */
export const ESTADO_UBICACION = {
  solicitando: 'solicitando',
  concedido: 'concedido',
  denegado: 'denegado',
} as const;

/** `pointerEvents` técnico de los pines (sin literales en JSX). */
export const PUNTEROS = {
  ninguno: 'none',
} as const;

/** Icono de la insignia «Destacado». */
export const ICONO_DESTACADO = 'star' as const;

/** `keyboardShouldPersistTaps` con nombre técnico (sin literales en JSX). */
export const TECLADO_LISTA = {
  persistente: 'handled',
} as const;

/** Animación del modal de la hoja inferior (sin literales en JSX). */
export const ANIMACION_MODAL = {
  deslizar: 'slide',
} as const;

export const TIPO_BANNER = {
  aviso: 'aviso',
  error: 'error',
} as const;

export const VARIANTE = {
  primario: 'primario',
  secundario: 'secundario',
  texto: 'texto',
} as const;

export type NombreIcono =
  | 'restaurant-outline'
  | 'bed-outline'
  | 'color-palette-outline'
  | 'camera-outline'
  | 'walk-outline'
  | 'people-outline'
  | 'location-outline'
  | 'navigate-outline'
  | 'close'
  | 'star';

export type FormaPin = 'circulo' | 'redondeada' | 'cuadrada' | 'pastilla';

export interface PresentacionCategoria {
  icono: NombreIcono;
  forma: FormaPin;
  fondo: string;
  etiqueta: ClaveCadena;
}

/**
 * Icono + forma + etiqueta por categoría: nunca se distingue solo por color
 * (tarea 2). Los colores salen del tema; las formas y los iconos diferencian.
 */
export const PRESENTACION_CATEGORIA: Record<string, PresentacionCategoria> = {
  restaurante: {
    icono: 'restaurant-outline',
    forma: 'circulo',
    fondo: colores.verdeAventuraTexto,
    etiqueta: 'mapa.categorias.restaurante',
  },
  hospedaje: {
    icono: 'bed-outline',
    forma: 'redondeada',
    fondo: colores.azulProfundo,
    etiqueta: 'mapa.categorias.hospedaje',
  },
  artesania: {
    icono: 'color-palette-outline',
    forma: 'cuadrada',
    fondo: colores.terracotaTexto,
    etiqueta: 'mapa.categorias.artesania',
  },
  atractivo: {
    icono: 'camera-outline',
    forma: 'pastilla',
    fondo: colores.azulProfundo,
    etiqueta: 'mapa.categorias.atractivo',
  },
  aventura: {
    icono: 'walk-outline',
    forma: 'circulo',
    fondo: colores.terracotaTexto,
    etiqueta: 'mapa.categorias.aventura',
  },
  guia: {
    icono: 'people-outline',
    forma: 'redondeada',
    fondo: colores.verdeAventuraTexto,
    etiqueta: 'mapa.categorias.guia',
  },
};

export const PRESENTACION_RESPALDO: PresentacionCategoria = {
  icono: 'location-outline',
  forma: 'circulo',
  fondo: colores.textoSecundario,
  etiqueta: 'mapa.categorias.otras',
};

/** Categorías visibles en los controles. */
export type CategoriaMapa = CategoriaPublica;

export type MunicipioMapa = MunicipioPublico;

/** Identificadores estables para las pruebas. */
export const TESTID = {
  pantalla: 'mapa-pantalla',
  mapa: 'mapa-view',
  mapaNoDisponible: 'mapa-no-disponible',
  bannerOffline: 'mapa-banner-offline',
  error: 'mapa-error',
  cargando: 'mapa-cargando',
  sinLugares: 'mapa-sin-lugares',
  ubicacionTarjeta: 'mapa-ubicacion-tarjeta',
  ubicacionBoton: 'mapa-ubicacion-boton',
  ubicacionDenegada: 'mapa-ubicacion-denegada',
  centrarBoton: 'mapa-centrar-boton',
  controles: 'mapa-controles',
  filtroAbierto: 'mapa-filtro-abierto',
  hoja: 'mapa-hoja',
  hojaCerrar: 'mapa-hoja-cerrar',
  hojaVerFicha: 'mapa-hoja-ver-ficha',
  pin: 'mapa-pin',
  grupo: 'mapa-grupo',
} as const;

export function testIdPin(id: string): string {
  return `${TESTID.pin}-${id}`;
}

export function testIdGrupo(id: string): string {
  return `${TESTID.grupo}-${id}`;
}

export function testIdCategoria(slug: string): string {
  return `mapa-filtro-categoria-${slug}`;
}

export function testIdRadio(metros: number): string {
  return `mapa-filtro-radio-${metros}`;
}

export function testIdMunicipio(id: number | null): string {
  return `mapa-filtro-municipio-${id === null ? 'mi-ubicacion' : id}`;
}
