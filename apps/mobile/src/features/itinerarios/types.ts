/**
 * Tipos y constantes de UI de itinerarios y rutas (FRONT-06).
 *
 * `ItinerarioVista` y `RutaVista` desacoplan la UI de WatermelonDB, igual que
 * `PoiVista` en el catálogo. Las constantes evitan literales en JSX.
 */
import type {
  CategoriaPublica,
  DesgloseCostos,
  AmbienteItinerario,
  ItinerarioPropuesta,
  ModoTransporteItinerario,
  MunicipioPublico,
  ParametrosItinerario,
} from '@trekko/contracts';

import type { VarianteBoton } from '@/shared/ui';

export type EstadoSyncItinerario = 'pendiente' | 'ok' | 'rechazada';

export interface ItinerarioVista {
  id: string;
  opId: string | null;
  servidorId: string | null;
  titulo: string | null;
  propuesta: ItinerarioPropuesta;
  creadoEn: number;
  estadoSync: EstadoSyncItinerario;
  motivoRechazo: string | null;
}

export interface ValoresFormulario {
  municipioId: number | null;
  fecha: string;
  duracionHoras: string;
  presupuestoMxn: string;
  intereses: string[];
  ambiente: AmbienteItinerario;
  /** Modo de Ola 3 (auto, caminando o bicicleta). */
  modoTransporte: ModoTransporteItinerario;
  incluirHospedaje: boolean;
  permitirDividirDias: boolean;
}

export type CampoFormulario =
  | 'municipioId'
  | 'fecha'
  | 'duracionHoras'
  | 'presupuestoMxn';

export type ErroresFormulario = Partial<Record<CampoFormulario, string>>;

/** Pasos del asistente «Crear itinerario» (UI-01). El paso 4 es el resumen. */
export const PASO = {
  viaje: 1,
  intereses: 2,
  logistica: 3,
  resumen: 4,
} as const;

export const TOTAL_PASOS = 4;

export const AMBIENTE = {
  combinado: 'combinado',
  aireLibre: 'aire_libre',
  bajoTecho: 'bajo_techo',
} as const;

export const MODO_TRANSPORTE = {
  auto: 'auto',
  caminando: 'caminando',
  bicicleta: 'bicicleta',
} as const;

/** Campos que se revisan en cada paso, para mostrar sus errores en el resumen. */
export const CAMPOS_POR_PASO: Record<number, CampoFormulario[]> = {
  [PASO.viaje]: ['municipioId', 'fecha', 'duracionHoras'],
  [PASO.intereses]: [],
  [PASO.logistica]: ['presupuestoMxn'],
  [PASO.resumen]: [],
};

export interface ResultadoGeneracion {
  propuesta: ItinerarioPropuesta;
  /** Número de candidatos usados por el generador local (0 si fue el servidor). */
  candidatos: number;
  /** POIs descartados por no tener horario, duración o categoría. */
  omitidos: number;
}

export interface ParadaRutaVista {
  poiId: string;
  orden: number;
  duracionVisitaMin: number;
  nombre: string;
  categoriaSlug: string;
  costoPromedio: number;
  /** Coordenadas de la caché local, para el trazo recto sin polyline. */
  lat?: number;
  lng?: number;
  /** Trazo real del par anterior; `null` en la primera o si falta. */
  polyline?: string | null;
}

/** Alternativa real del catálogo local para un horario libre (Edición 03–04). */
export interface SugerenciaParada {
  poiId: string;
  nombre: string;
  detalle: string;
  descripcion: string;
  recomendada: boolean;
}

export interface RutaResumen {
  id: string;
  tipo: 'original' | 'comunitaria';
  estado: 'borrador' | 'validada' | 'publicada';
  titulo: string;
  descripcion: string | null;
  municipioId: number;
  autor: { id: string; nombre: string };
  costoEstimado: number;
  duracionMin: number;
  usos: number;
  publicadaEn?: string;
}

export interface RutaVista extends RutaResumen {
  paradas: ParadaRutaVista[];
}

/** Datos auxiliares que el formulario necesita del catálogo local. */
export interface CatalogosFormulario {
  municipios: MunicipioPublico[];
  categorias: CategoriaPublica[];
}

export type DesgloseVista = DesgloseCostos;

/** Opciones aceptadas por el formulario (parametrizadas para el servidor). */
export type ParametrosFormulario = ParametrosItinerario;

/** Roles de accesibilidad (evita literales en JSX). */
export const ROLES = {
  boton: 'button',
  encabezado: 'header',
  resumen: 'summary',
} as const;

export const REGION_VIVA = {
  educada: 'polite',
  asertiva: 'assertive',
} as const;

export const TECLADO = {
  numero: 'number-pad',
  decimal: 'decimal-pad',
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
} as const;

export const ICONOS = {
  dentro: 'checkmark-circle-outline',
  fuera: 'alert-circle-outline',
  pendiente: 'cloud-upload-outline',
  ok: 'cloud-done-outline',
  rechazada: 'cloud-offline-outline',
  ruta: 'map-outline',
  parada: 'location-outline',
  reloj: 'time-outline',
  dinero: 'cash-outline',
  alternativas: 'swap-horizontal-outline',
  dividir: 'calendar-outline',
  eliminar: 'trash-outline',
  /** Lista de paradas del estado vacío (DESIGN.md §6.11). */
  lista: 'list-outline',
  editar: 'create-outline',
} as const;

/** Identificadores estables para pruebas de pantalla y componente. */
export const TESTID = {
  formulario: 'itinerario-formulario',
  municipio: 'itinerario-municipio',
  fecha: 'itinerario-fecha',
  duracion: 'itinerario-duracion',
  presupuesto: 'itinerario-presupuesto',
  generar: 'itinerario-generar',
  continuar: 'itinerario-continuar',
  resultado: 'itinerario-resultado',
  resultadoTotal: 'itinerario-resultado-total',
  resultadoDuracion: 'itinerario-resultado-duracion',
  resultadoModo: 'itinerario-resultado-modo',
  resultadoDistancia: 'itinerario-resultado-distancia',
  resultadoMapa: 'itinerario-resultado-mapa',
  rutaTrazado: 'ruta-trazado',
  guardar: 'itinerario-guardar',
  editar: 'itinerario-editar',
  avisoLocal: 'itinerario-aviso-local',
  lista: 'itinerarios-lista',
  listaVacia: 'itinerarios-lista-vacia',
  listaGuardado: 'itinerarios-lista-guardado',
  crear: 'itinerarios-crear',
  sincronizacion: 'itinerario-sincronizacion',
  eliminar: 'itinerario-eliminar',
  editarParadas: 'itinerario-editar-paradas',
  edicionQuitar: 'itinerario-edicion-quitar',
  edicionConfirmar: 'itinerario-edicion-confirmar',
  edicionSugerencia: 'itinerario-edicion-sugerencia',
  edicionGuardar: 'itinerario-edicion-guardar',
  rutas: 'itinerarios-rutas',
  rutaTarjeta: 'itinerarios-ruta',
  rutaDetalle: 'ruta-detalle',
  rutaUsar: 'ruta-usar',
  rutaDerivar: 'ruta-derivar',
  rutaAtribucion: 'ruta-atribucion',
  rutaGuardar: 'ruta-guardar',
  rutaIniciar: 'ruta-iniciar',
  rutaFecha: 'ruta-fecha',
  rutaVacia: 'ruta-vacia',
} as const;

export function testIdCategoria(slug: string): string {
  return `itinerario-interes-${slug}`;
}

/** Chip del modo de transporte (Ola 3). */
export function testIdModo(modo: string): string {
  return `itinerario-modo-${modo}`;
}

/** Insignia «Estimado» de una parada (Ola 3). */
export function testIdEstimado(dia: number, poiId: string): string {
  return `itinerario-parada-estimado-${dia}-${poiId}`;
}

/** Segmento de trazo dibujado en el mapa (Ola 3). */
export function testIdTrazadoSegmento(prefijo: string, indice: number): string {
  return `${prefijo}-segmento-${indice}`;
}

export function testIdSugerencia(tipo: string): string {
  return `itinerario-sugerencia-${tipo}`;
}

/** Alternativa real del catálogo en la edición de paradas (Edición 04). */
export function testIdSugerenciaParada(poiId: string): string {
  return `${TESTID.edicionSugerencia}-${poiId}`;
}

export function testIdMunicipio(id: number): string {
  return `itinerario-municipio-${id}`;
}

export function testIdRuta(id: string): string {
  return `${TESTID.rutaTarjeta}-${id}`;
}

export function testIdEliminar(id: string): string {
  return `${TESTID.eliminar}-${id}`;
}

export function testIdParada(dia: number, poiId: string): string {
  return `itinerario-parada-${dia}-${poiId}`;
}

export function claveDia(dia: number, fecha: string): string {
  return `${dia}-${fecha}`;
}

export function claveParada(dia: number, orden: number, poiId: string): string {
  return `${dia}-${orden}-${poiId}`;
}

export function claveParadaRuta(orden: number, poiId: string): string {
  return `${orden}-${poiId}`;
}

export function claveSugerencia(tipo: string, indice: number): string {
  return `${tipo}-${indice}`;
}

export function claveAdvertencia(codigo: string, indice: number): string {
  return `${codigo}-${indice}`;
}
