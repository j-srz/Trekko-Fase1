/**
 * Constantes y tipos de UI del panel del prestador (OLA-2-B5).
 *
 * Las listas de valores técnicos reflejan los contratos de `@trekko/contracts`
 * (importados solo como tipo). Las constantes existen para no escribir cadenas
 * literales en JSX (`react/jsx-no-literals`, F0101-11).
 */
import type { TextInputProps } from 'react-native';

import type {
  ClaseServicio,
  DificultadActividad,
  EstadoOferta,
  EstadoPublicacion,
  ModalidadServicio,
  ModoActividad,
  TipoPersonaTarifa,
  TipoPrestador,
  UnidadPrecio,
} from '@trekko/contracts';

import type { TipoBanner, TonoInsignia, VarianteBoton } from '@/shared/ui';

/** Rutas del panel (expo-router). */
export const RUTAS_PRESTADOR = {
  panel: '/prestador/index',
  registro: '/prestador/registro',
  editar: '/prestador/editar',
  negocio: '/prestador/negocio',
  suscripcion: '/prestador/suscripcion',
  servicios: '/prestador/servicios',
  servicioNuevo: '/prestador/servicio/nuevo',
  actividades: '/prestador/actividades',
  actividadNueva: '/prestador/actividad/nuevo',
  tarifas: '/prestador/tarifas/index',
  fotos: '/prestador/fotos/index',
  lugarNuevo: '/prestador/lugar/nuevo',
} as const;

export function rutaServicio(id: string) {
  return { pathname: '/prestador/servicio/[id]', params: { id } } as const;
}

export function rutaActividad(id: string) {
  return { pathname: '/prestador/actividad/[id]', params: { id } } as const;
}

export function rutaLugar(id: string) {
  return { pathname: '/prestador/lugar/[id]', params: { id } } as const;
}

export function rutaTarifas(fichaId: string) {
  return {
    pathname: '/prestador/tarifas/[fichaId]',
    params: { fichaId },
  } as const;
}

export function rutaFotos(fichaId: string) {
  return {
    pathname: '/prestador/fotos/[fichaId]',
    params: { fichaId },
  } as const;
}

export const TIPOS_PRESTADOR: readonly TipoPrestador[] = [
  'persona',
  'empresa',
  'cooperativa',
];

export const CLASES_SERVICIO: readonly ClaseServicio[] = [
  'guia',
  'tour',
  'taller',
  'renta',
  'transporte',
  'fotografia',
];

export const MODALIDADES_SERVICIO: readonly ModalidadServicio[] = [
  'en_sitio',
  'punto_encuentro',
  'a_domicilio',
  'zona',
];

export const UNIDADES_PRECIO: readonly UnidadPrecio[] = [
  'persona',
  'vehiculo',
  'grupo',
];

export const MODOS_ACTIVIDAD: readonly ModoActividad[] = [
  'autoguiada',
  'con_prestador',
];

export const DIFICULTADES_ACTIVIDAD: readonly DificultadActividad[] = [
  'baja',
  'media',
  'alta',
];

export const TIPOS_PERSONA: readonly TipoPersonaTarifa[] = [
  'adulto',
  'nino',
  'estudiante',
  'inapam',
  'general',
];

export const ESTADOS_OFERTA: readonly EstadoOferta[] = [
  'borrador',
  'publicado',
  'oculto',
];

/** Alta de lugar: el API no permite crear en borrador. */
export const ESTADOS_LUGAR_NUEVO = ['publicado', 'oculto'] as const;

/** Edición de lugar: estados de publicación del contrato. */
export const ESTADOS_LUGAR: readonly EstadoPublicacion[] = [
  'borrador',
  'en_revision',
  'publicado',
  'oculto',
];

/** Días del horario semanal, en el orden de presentación. */
export const DIAS_HORARIO = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'] as const;

export type DiaHorario = (typeof DIAS_HORARIO)[number];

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

export const TONO_INSIGNIA = {
  verde: 'verde',
  neutro: 'neutro',
  oscuro: 'oscuro',
  aviso: 'aviso',
} as const satisfies Record<string, TonoInsignia>;

export const REDIMENSION = {
  cover: 'cover',
} as const;

export const ROLES = {
  boton: 'button',
  encabezado: 'header',
  resumen: 'summary',
} as const;

export const TECLADO = {
  numero: 'number-pad',
  decimal: 'decimal-pad',
  correo: 'email-address',
  telefono: 'phone-pad',
  hora: 'numbers-and-punctuation',
  url: 'url',
} as const satisfies Record<string, TextInputProps['keyboardType']>;

export const AUTOCOMPLETAR = {
  nombre: 'name',
  correo: 'email',
  telefono: 'tel',
  url: 'url',
} as const satisfies Record<string, TextInputProps['autoComplete']>;

export const TIPO_CONTENIDO = {
  telefono: 'telephoneNumber',
  correo: 'emailAddress',
} as const satisfies Record<string, TextInputProps['textContentType']>;

export const ICONOS = {
  panel: 'briefcase-outline',
  negocio: 'storefront-outline',
  servicios: 'ribbon-outline',
  actividades: 'walk-outline',
  tarifas: 'pricetags-outline',
  fotos: 'images-outline',
  suscripcion: 'card-outline',
  editar: 'create-outline',
  agregar: 'add-circle-outline',
  siguiente: 'chevron-forward',
  ubicacion: 'locate-outline',
  verificado: 'shield-checkmark-outline',
  pendiente: 'time-outline',
  cerrar: 'close-outline',
  foto: 'image-outline',
  base: 'star-outline',
} as const;

/** Identificadores estables para las pruebas de pantalla. */
export const TESTID = {
  entradaPerfil: 'perfil-prestador',
  panel: 'prestador-panel',
  panelCargando: 'prestador-panel-cargando',
  panelError: 'prestador-panel-error',
  panelSinPerfil: 'prestador-panel-sin-perfil',
  panelRegistrarme: 'prestador-panel-registrarme',
  panelNegocio: 'prestador-panel-negocio',
  panelServicios: 'prestador-panel-servicios',
  panelActividades: 'prestador-panel-actividades',
  panelTarifas: 'prestador-panel-tarifas',
  panelFotos: 'prestador-panel-fotos',
  panelSuscripcion: 'prestador-panel-suscripcion',
  panelEditar: 'prestador-panel-editar',
  registroNombre: 'prestador-registro-nombre',
  registroGuardar: 'prestador-registro-guardar',
  editarNombre: 'prestador-editar-nombre',
  editarGuardar: 'prestador-editar-guardar',
  negocioNombre: 'prestador-negocio-nombre',
  negocioGuardar: 'prestador-negocio-guardar',
  negocioSuscripcion: 'prestador-negocio-suscripcion',
  negocioLugares: 'prestador-negocio-lugares',
  negocioAgregarLugar: 'prestador-negocio-agregar-lugar',
  negocioError: 'prestador-negocio-error',
  lugarNombre: 'prestador-lugar-nombre',
  lugarLat: 'prestador-lugar-lat',
  lugarLng: 'prestador-lugar-lng',
  lugarUsarUbicacion: 'prestador-lugar-usar-ubicacion',
  lugarGuardar: 'prestador-lugar-guardar',
  servicioNombre: 'prestador-servicio-nombre',
  servicioGuardar: 'prestador-servicio-guardar',
  servicioRentaAviso: 'prestador-servicio-renta-aviso',
  actividadNombre: 'prestador-actividad-nombre',
  actividadGuardar: 'prestador-actividad-guardar',
  tarifasLista: 'prestador-tarifas-lista',
  tarifaNombre: 'prestador-tarifa-nombre',
  tarifaPrecio: 'prestador-tarifa-precio',
  tarifaBase: 'prestador-tarifa-base',
  tarifaGuardar: 'prestador-tarifa-guardar',
  tarifaError: 'prestador-tarifa-error',
  tarifaBaseBadge: 'prestador-tarifa-base-badge',
  fotosLista: 'prestador-fotos-lista',
  fotoUrl: 'prestador-foto-url',
  fotoGuardar: 'prestador-foto-guardar',
  seleccionFichas: 'prestador-seleccion-fichas',
  tipoPrestador: 'tipo-prestador',
  prestadorDescripcion: 'prestador-descripcion',
  prestadorTelefono: 'prestador-telefono',
  prestadorWhatsapp: 'prestador-whatsapp',
  prestadorCorreo: 'prestador-correo',
  prestadorSitio: 'prestador-sitio',
  prestadorInstagram: 'prestador-instagram',
  prestadorIdiomas: 'prestador-idiomas',
  negocioCategoria: 'negocio-categoria',
  lugarDescripcion: 'prestador-lugar-descripcion',
  lugarCategoria: 'lugar-categoria',
  lugarMunicipio: 'lugar-municipio',
  lugarEstado: 'lugar-estado',
  servicioDescripcion: 'prestador-servicio-descripcion',
  servicioClase: 'servicio-clase',
  servicioModalidad: 'servicio-modalidad',
  servicioLugar: 'servicio-lugar',
  servicioLat: 'prestador-servicio-lat',
  servicioLng: 'prestador-servicio-lng',
  servicioUsarUbicacion: 'prestador-servicio-usar-ubicacion',
  servicioDuracionMin: 'prestador-servicio-duracion-min',
  servicioDuracionMax: 'prestador-servicio-duracion-max',
  servicioPrecio: 'prestador-servicio-precio',
  servicioCapacidad: 'prestador-servicio-capacidad',
  servicioUnidad: 'servicio-unidad',
  servicioIdiomas: 'prestador-servicio-idiomas',
  servicioIncluye: 'prestador-servicio-incluye',
  servicioReserva: 'prestador-servicio-reserva',
  servicioTemporada: 'prestador-servicio-temporada',
  servicioEstado: 'servicio-estado',
  actividadDescripcion: 'prestador-actividad-descripcion',
  actividadModo: 'actividad-modo',
  actividadOrigen: 'actividad-origen',
  actividadReferencia: 'actividad-referencia',
  actividadDificultad: 'actividad-dificultad',
  actividadDuracionMin: 'prestador-actividad-duracion-min',
  actividadDuracionMax: 'prestador-actividad-duracion-max',
  actividadTemporada: 'prestador-actividad-temporada',
  actividadEquipo: 'prestador-actividad-equipo',
  actividadEdad: 'prestador-actividad-edad',
  actividadCosto: 'prestador-actividad-costo',
  actividadEstado: 'actividad-estado',
  tarifaTipoPersona: 'tarifa-tipo-persona',
  tarifaUnidad: 'tarifa-unidad',
  tarifaCondiciones: 'prestador-tarifa-condiciones',
  tarifaVigenciaInicio: 'prestador-tarifa-vigencia-inicio',
  tarifaVigenciaFin: 'prestador-tarifa-vigencia-fin',
  fotoAlt: 'prestador-foto-alt',
  fotoCredito: 'prestador-foto-credito',
  fotoOrden: 'prestador-foto-orden',
  fotoPortada: 'prestador-foto-portada',
} as const;

/** Prefijos estables para los testID compuestos de los formularios. */
export const PREFIJOS = {
  lugar: 'lugar',
  horario: 'lugar-horario',
  servicio: 'servicio',
  negocio: 'negocio',
  foto: 'foto',
  tarifa: 'tarifa',
} as const;

/** Estados del hook de ubicación que la UI necesita comparar. */
export const ESTADO_UBICACION = {
  solicitando: 'solicitando',
} as const;

export function testIdCampo(prefijo: string, sufijo: string): string {
  return `${prefijo}-${sufijo}`;
}

export function testIdDia(prefijo: string, dia: string, sufijo: string): string {
  return `${prefijo}-${dia}-${sufijo}`;
}

export function testIdFichaPropia(prefijo: string, id: string): string {
  return `${prefijo}-${id}`;
}

export function claveFormulario(prefijo: string, valor: string | number): string {
  return `${prefijo}-${valor}`;
}

export function testIdFicha(fichaId: string): string {
  return `prestador-ficha-${fichaId}`;
}

export function testIdOpcion(campo: string, valor: string): string {
  return `prestador-${campo}-${valor}`;
}

/** Ficha propia resumida para los selectores de tarifas y fotos. */
export interface FichaPropia {
  id: string;
  nombre: string;
  tipo: 'lugar' | 'servicio' | 'actividad';
}

/** Estado de un día en el editor de horario. */
export interface DiaHorarioEditor {
  abierto: boolean;
  apertura: string;
  cierre: string;
}

export type HorarioEditor = Record<DiaHorario, DiaHorarioEditor>;

/** Datos del formulario de perfil de prestador (texto de UI). */
export interface DatosPrestadorForm {
  tipo: TipoPrestador;
  nombre: string;
  descripcion: string;
  telefono: string;
  whatsapp: string;
  correoContacto: string;
  sitioWeb: string;
  instagram: string;
  idiomas: string;
}
