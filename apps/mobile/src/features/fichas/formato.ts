/**
 * Formato de fichas públicas (OLA-2-B5, móvil B).
 *
 * Solo combina valores con las cadenas de `core/i18n/es.ts`; no introduce texto
 * de UI propio. Reutiliza las etiquetas de valores técnicos del panel del
 * prestador porque son el mismo catálogo de contratos.
 */
import type {
  DuracionObservada,
  FuenteDuracion,
  ModalidadServicio,
  ModoActividad,
  DificultadActividad,
  ClaseServicio,
  EstadoOferta,
  EstadoPublicacion,
  Tarifa,
  TipoPersonaTarifa,
  UnidadPrecio,
} from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import type { FichaVista, OfertaLugar } from './types';

const TIPOS_FICHA: Record<FichaVista['tipo'], string> = {
  lugar: t('ficha.tipo.lugar'),
  servicio: t('ficha.tipo.servicio'),
  actividad: t('ficha.tipo.actividad'),
  evento: t('ficha.tipo.evento'),
};

const ESTADOS: Record<EstadoPublicacion | EstadoOferta, string> = {
  borrador: t('ficha.estados.borrador'),
  en_revision: t('ficha.estados.en_revision'),
  publicado: t('ficha.estados.publicado'),
  oculto: t('ficha.estados.oculto'),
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

const TIPOS_PERSONA: Record<TipoPersonaTarifa, string> = {
  adulto: t('prestador.tarifas.tipos.adulto'),
  nino: t('prestador.tarifas.tipos.nino'),
  estudiante: t('prestador.tarifas.tipos.estudiante'),
  inapam: t('prestador.tarifas.tipos.inapam'),
  general: t('prestador.tarifas.tipos.general'),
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

const FUENTES_DURACION: Record<FuenteDuracion, string> = {
  proveedor: t('ficha.duracionFuentes.proveedor'),
  categoria: t('ficha.duracionFuentes.categoria'),
  check_in: t('ficha.duracionFuentes.check_in'),
  aporte: t('ficha.duracionFuentes.aporte'),
  modelo: t('ficha.duracionFuentes.modelo'),
};

export function etiquetaTipoFicha(tipo: FichaVista['tipo']): string {
  return TIPOS_FICHA[tipo];
}

export function etiquetaEstadoFicha(
  estado: EstadoPublicacion | EstadoOferta,
): string {
  return ESTADOS[estado];
}

export function etiquetaClaseServicio(clase: ClaseServicio): string {
  return CLASES[clase];
}

export function etiquetaModalidad(modalidad: ModalidadServicio): string {
  return MODALIDADES[modalidad];
}

export function etiquetaUnidad(unidad: UnidadPrecio): string {
  return UNIDADES[unidad];
}

export function etiquetaTipoPersona(tipo: TipoPersonaTarifa): string {
  return TIPOS_PERSONA[tipo];
}

export function etiquetaModo(modo: ModoActividad): string {
  return MODOS[modo];
}

export function etiquetaDificultad(dificultad: DificultadActividad): string {
  return DIFICULTADES[dificultad];
}

export function etiquetaFuenteDuracion(fuente: FuenteDuracion): string {
  return FUENTES_DURACION[fuente];
}

/** Monto en pesos, sin decimales innecesarios (`$120`, `$66.50`). */
export function formatearPrecio(monto: number): string {
  if (!Number.isFinite(monto) || monto < 0) {
    return '$0';
  }
  const valor = Number.isInteger(monto) ? String(monto) : monto.toFixed(2);
  return `$${valor}`;
}

/** Duración legible: `1 h 30 min`, `2 h`, `45 min`. */
export function textoDuracion(minutos: number): string {
  if (!Number.isFinite(minutos) || minutos <= 0) {
    return `0 ${t('itinerarios.unidades.minuto')}`;
  }
  const total = Math.round(minutos);
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  const h = t('itinerarios.unidades.hora');
  const min = t('itinerarios.unidades.minuto');
  if (horas === 0) {
    return `${resto} ${min}`;
  }
  if (resto === 0) {
    return `${horas} ${h}`;
  }
  return `${horas} ${h} ${resto} ${min}`;
}

/** `45 min` o `60–90 min` según lo declare la ficha. */
export function textoRangoDuracion(
  minimo: number | null,
  maximo: number | null,
): string {
  if (minimo === null && maximo === null) {
    return t('ficha.sinDuracion');
  }
  if (minimo !== null && maximo !== null && minimo !== maximo) {
    return `${textoDuracion(minimo)}–${textoDuracion(maximo)}`;
  }
  const valor = minimo ?? maximo ?? 0;
  return textoDuracion(valor);
}

/** Línea de una tarifa: tipo de persona, precio y unidad. */
export function textoTarifa(tarifa: Tarifa): string {
  const partes = [
    tarifa.nombre.trim().length > 0 ? tarifa.nombre : etiquetaTipoPersona(tarifa.tipoPersona),
    `${formatearPrecio(tarifa.precio)} ${tarifa.moneda}`,
    etiquetaUnidad(tarifa.unidad),
  ];
  return partes.join(' · ');
}

/** Detalle de una oferta del lugar: clase/modo, duración y precio. */
export function detalleOferta(oferta: OfertaLugar): string {
  const partes: string[] = [];
  if (oferta.clase !== null) {
    partes.push(etiquetaClaseServicio(oferta.clase));
  } else if (oferta.modo !== null) {
    partes.push(etiquetaModo(oferta.modo));
  }
  if (oferta.duracionMin !== null) {
    partes.push(textoDuracion(oferta.duracionMin));
  }
  if (oferta.precio !== null && oferta.precio >= 0) {
    partes.push(formatearPrecio(oferta.precio));
  }
  return partes.join(' · ');
}

/** `4 de 5`: texto accesible de una calificación (nunca solo estrellas). */
export function textoCalificacion(valor: number): string {
  return `${valor} ${t('ficha.experiencia.calificacionTexto')}`;
}

/** Fuentes con muestra de la duración observada (E-55). */
export function fuentesDuracionObservada(
  duracion: DuracionObservada,
): { fuente: string; texto: string }[] {
  return duracion.fuentes
    .filter((fila) => fila.n > 0 && fila.p50Min !== null)
    .map((fila) => {
      const partes = [
        `${t('ficha.observadaLinea')}: ${textoDuracion(fila.p50Min ?? 0)}`,
      ];
      if (fila.p90Min !== null) {
        partes.push(`${t('ficha.observadaP90')}: ${textoDuracion(fila.p90Min)}`);
      }
      partes.push(`${fila.n} ${t('ficha.observadaMuestras')}`);
      return {
        fuente: etiquetaFuenteDuracion(fila.fuente),
        texto: partes.join(' · '),
      };
    });
}

/** Coordenadas legibles de un punto de encuentro. */
export function textoCoordenadas(punto: { lat: number; lng: number }): string {
  return `${punto.lat.toFixed(5)}, ${punto.lng.toFixed(5)}`;
}
