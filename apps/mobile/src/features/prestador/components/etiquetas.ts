/** Etiquetas visibles para los valores técnicos del contrato. */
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

import { cadenas, t } from '@/core/i18n/es';

const TIPOS: Record<TipoPrestador, string> = {
  persona: t('prestador.tipos.persona'),
  empresa: t('prestador.tipos.empresa'),
  cooperativa: t('prestador.tipos.cooperativa'),
};

const CLASES: Record<ClaseServicio, string> = {
  guia: t('prestador.servicio.clases.guia'),
  tour: t('prestador.servicio.clases.tour'),
  taller: t('prestador.servicio.clases.taller'),
  renta: t('prestador.servicio.clases.renta'),
  transporte: t('prestador.servicio.clases.transporte'),
  fotografia: t('prestador.servicio.clases.fotografia'),
};

const MODALIDADES: Record<ModalidadServicio, string> = {
  en_sitio: t('prestador.servicio.modalidades.en_sitio'),
  punto_encuentro: t('prestador.servicio.modalidades.punto_encuentro'),
  a_domicilio: t('prestador.servicio.modalidades.a_domicilio'),
  zona: t('prestador.servicio.modalidades.zona'),
};

const UNIDADES: Record<UnidadPrecio, string> = {
  persona: t('prestador.servicio.unidades.persona'),
  vehiculo: t('prestador.servicio.unidades.vehiculo'),
  grupo: t('prestador.servicio.unidades.grupo'),
};

const MODOS: Record<ModoActividad, string> = {
  autoguiada: t('prestador.actividad.modos.autoguiada'),
  con_prestador: t('prestador.actividad.modos.con_prestador'),
};

const DIFICULTADES: Record<DificultadActividad, string> = {
  baja: t('prestador.actividad.dificultades.baja'),
  media: t('prestador.actividad.dificultades.media'),
  alta: t('prestador.actividad.dificultades.alta'),
};

const TIPOS_PERSONA: Record<TipoPersonaTarifa, string> = {
  adulto: t('prestador.tarifas.tipos.adulto'),
  nino: t('prestador.tarifas.tipos.nino'),
  estudiante: t('prestador.tarifas.tipos.estudiante'),
  inapam: t('prestador.tarifas.tipos.inapam'),
  general: t('prestador.tarifas.tipos.general'),
};

const ESTADOS: Record<EstadoPublicacion | EstadoOferta, string> = {
  borrador: t('prestador.estados.borrador'),
  en_revision: t('prestador.estados.en_revision'),
  publicado: t('prestador.estados.publicado'),
  oculto: t('prestador.estados.oculto'),
};

const DIAS: Record<keyof typeof cadenas.catalogo.dias, string> = {
  lun: cadenas.catalogo.dias.lun,
  mar: cadenas.catalogo.dias.mar,
  mie: cadenas.catalogo.dias.mie,
  jue: cadenas.catalogo.dias.jue,
  vie: cadenas.catalogo.dias.vie,
  sab: cadenas.catalogo.dias.sab,
  dom: cadenas.catalogo.dias.dom,
};

export function etiquetaTipoPrestador(valor: TipoPrestador): string {
  return TIPOS[valor];
}

export function etiquetaClase(valor: ClaseServicio): string {
  return CLASES[valor];
}

export function etiquetaModalidad(valor: ModalidadServicio): string {
  return MODALIDADES[valor];
}

export function etiquetaUnidad(valor: UnidadPrecio): string {
  return UNIDADES[valor];
}

export function etiquetaModo(valor: ModoActividad): string {
  return MODOS[valor];
}

export function etiquetaDificultad(valor: DificultadActividad): string {
  return DIFICULTADES[valor];
}

export function etiquetaTipoPersona(valor: TipoPersonaTarifa): string {
  return TIPOS_PERSONA[valor];
}

export function etiquetaEstado(
  valor: EstadoPublicacion | EstadoOferta,
): string {
  return ESTADOS[valor];
}

export function etiquetaDia(dia: keyof typeof DIAS): string {
  return DIAS[dia];
}

/** Detalle de una fila de servicio: clase y estado. */
export function detalleServicio(
  clase: ClaseServicio,
  estado: EstadoOferta,
): string {
  return `${CLASES[clase]} · ${ESTADOS[estado]}`;
}

/** Detalle de una fila de actividad: modo y estado. */
export function detalleActividad(
  modo: ModoActividad,
  estado: EstadoOferta,
): string {
  return `${MODOS[modo]} · ${ESTADOS[estado]}`;
}

/** Línea de precio de una tarifa. */
export function textoTarifa(tarifa: {
  tipoPersona: TipoPersonaTarifa;
  precio: number;
  moneda: string;
  unidad: UnidadPrecio;
}): string {
  return `${TIPOS_PERSONA[tarifa.tipoPersona]} · $${tarifa.precio} ${tarifa.moneda} · ${UNIDADES[tarifa.unidad]}`;
}
