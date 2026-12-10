/**
 * Formato de itinerarios (FRONT-06). Solo combina valores con las cadenas de
 * `core/i18n/es.ts`; no contiene texto de UI propio.
 */
import type {
  ModoTransporteItinerario,
  ParametrosItinerario,
  TrasladoParada,
} from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import type { EstadoSyncItinerario, ItinerarioVista } from './types';

/** `publico` solo existe en itinerarios guardados antes de Ola 3. */
export type ModoTransporteVista = ModoTransporteItinerario | 'publico';

/**
 * Modo efectivo de una propuesta. Lee `modoTransporte` y, en itinerarios
 * antiguos, mapea el legacy `medioTransporte` (`a_pie` → `caminando`).
 */
export function modoDeParametros(
  parametros: ParametrosItinerario,
): ModoTransporteVista {
  if (parametros.modoTransporte !== undefined) {
    return parametros.modoTransporte;
  }
  switch (parametros.medioTransporte) {
    case 'a_pie':
      return 'caminando';
    case 'publico':
      return 'publico';
    case 'auto':
    default:
      return 'auto';
  }
}

const CLAVE_MODO = {
  auto: 'itinerarios.modo.auto',
  caminando: 'itinerarios.modo.caminando',
  bicicleta: 'itinerarios.modo.bicicleta',
  publico: 'itinerarios.modo.publico',
} as const;

/** `Auto`, `Caminando`, `Bicicleta` o el legacy `Transporte público`. */
export function etiquetaModo(modo: ModoTransporteVista): string {
  return t(CLAVE_MODO[modo]);
}

/** Monto en pesos, sin decimales innecesarios (`$650`, `$66.67`). */
export function formatearMxn(monto: number): string {
  if (!Number.isFinite(monto)) {
    return `$0`;
  }
  const valor = Number.isInteger(monto) ? String(monto) : monto.toFixed(2);
  return `$${valor}`;
}

/** Duración legible: `5 h 30 min`, `2 h`, `45 min`. */
export function formatearDuracion(minutos: number): string {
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

/** Fecha `YYYY-MM-DD` (o ISO) en formato largo local. */
export function formatearFecha(fecha: string): string {
  if (fecha.length === 0) {
    return fecha;
  }
  const instante = new Date(
    fecha.length === 10 ? `${fecha}T12:00:00Z` : fecha,
  );
  if (Number.isNaN(instante.getTime())) {
    return fecha;
  }
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(instante);
  } catch {
    return fecha.slice(0, 10);
  }
}

/** Marca temporal en formato corto (`dd/mm/aaaa hh:mm`). */
export function formatearFechaHora(ms: number): string {
  const instante = new Date(ms);
  if (Number.isNaN(instante.getTime())) {
    return '';
  }
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(instante);
  } catch {
    return instante.toISOString().slice(0, 16).replace('T', ' ');
  }
}

/** Título visible: el guardado o uno derivado de la fecha del viaje. */
export function tituloItinerario(itinerario: ItinerarioVista): string {
  const guardado = itinerario.titulo?.trim();
  if (guardado !== undefined && guardado.length > 0) {
    return guardado;
  }
  return `${t('itinerarios.lista.sinTitulo')} ${formatearFecha(
    itinerario.propuesta.parametros.fecha,
  )}`;
}

/** Texto + icono del estado de sincronización (nunca solo color). */
export function etiquetaSync(estado: EstadoSyncItinerario): string {
  switch (estado) {
    case 'pendiente':
      return t('itinerarios.sync.pendiente');
    case 'rechazada':
      return t('itinerarios.sync.rechazada');
    default:
      return t('itinerarios.sync.ok');
  }
}

/** Kilómetros con un decimal: `13.3 km`, `1.0 km`. */
export function formatearDistanciaKm(km: number): string {
  const valor = Number.isFinite(km) && km >= 0 ? km : 0;
  return `${valor.toFixed(1)} ${t('itinerarios.parada.km')}`;
}

/** Metros de Ola 3 a kilómetros con un decimal: `13333` → `13.3 km`. */
export function formatearDistanciaM(metros: number): string {
  return formatearDistanciaKm(metros / 1000);
}

/** `36.0 km`: distancia total de una propuesta de Ola 3. */
export function textoDistanciaTotal(distanciaTotalM: number): string {
  return formatearDistanciaM(distanciaTotalM);
}

/** Distancia de un traslado: usa `m` (Ola 3) o el `km` legacy. */
export function textoDistanciaTraslado(traslado: TrasladoParada): string {
  if (traslado.m !== undefined && Number.isFinite(traslado.m)) {
    return formatearDistanciaM(traslado.m);
  }
  const km = Number.isInteger(traslado.km)
    ? String(traslado.km)
    : traslado.km.toFixed(1);
  return `${km} ${t('itinerarios.parada.km')}`;
}

/** `13.3 km · 20 min · $66.67`: traslado de una parada. */
export function textoTraslado(traslado: TrasladoParada | null): string {
  if (traslado === null) {
    return t('itinerarios.parada.sinTraslado');
  }
  const partes = [
    textoDistanciaTraslado(traslado),
    `${Math.round(traslado.min)} ${t('itinerarios.parada.minutos')}`,
  ];
  if (traslado.costoMxn > 0) {
    partes.push(formatearMxn(traslado.costoMxn));
  }
  return partes.join(' · ');
}

/** Aviso de datos locales ("Calculado con datos de …"). */
export function textoDatosLocales(datosActualizadosA: string | undefined): string {
  if (datosActualizadosA === undefined || datosActualizadosA.length === 0) {
    return t('itinerarios.local.sinFecha');
  }
  const fecha = Date.parse(datosActualizadosA);
  if (Number.isNaN(fecha)) {
    return t('itinerarios.local.sinFecha');
  }
  return `${t('itinerarios.local.conFecha')} ${formatearFechaHora(fecha)}`;
}

/** Título automático al guardar (municipio + fecha). */
export function tituloPorDefecto(municipio: string, fecha: string): string {
  return `${municipio} · ${formatearFecha(fecha)}`;
}

/** `$650 · 5 h 30 min`: resumen de una tarjeta de itinerario. */
export function textoResumenItinerario(itinerario: ItinerarioVista): string {
  return `${formatearMxn(itinerario.propuesta.costoTotalMxn)} · ${formatearDuracion(
    itinerario.propuesta.duracionTotalMin,
  )}`;
}

/** `Creado: 24/11/2026` para la lista local. */
export function textoCreado(creadoEn: number): string {
  const fecha = new Date(creadoEn);
  const valor = Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleDateString('es-MX');
  return `${t('itinerarios.lista.creado')}: ${valor}`;
}

/** `Motivo: …` cuando el sync rechazó el itinerario. */
export function textoMotivo(motivo: string): string {
  return `${t('itinerarios.sync.motivo')}: ${motivo}`;
}

/** `$100 · 2 h`: resumen de una ruta. */
export function textoMetaRuta(costo: number, duracionMin: number): string {
  return `${formatearMxn(costo)} · ${formatearDuracion(duracionMin)}`;
}

/** `12 usos`, con etiqueta i18n. */
export function textoUsos(usos: number): string {
  return `${usos} ${t('itinerarios.rutas.usos')}`;
}

/** `Costo estimado: $100`. */
export function textoCostoRuta(costo: number): string {
  return `${t('itinerarios.rutas.costo')}: ${formatearMxn(costo)}`;
}

/** `Duración estimada: 2 h`. */
export function textoDuracionRuta(minutos: number): string {
  return `${t('itinerarios.rutas.duracion')}: ${formatearDuracion(minutos)}`;
}

/** `Autor: …`. */
export function textoAutorRuta(nombre: string): string {
  return `${t('itinerarios.rutas.autor')}: ${nombre}`;
}

/** `Día 1 · 29 de noviembre de 2026`. */
export function textoDia(dia: number, fecha: string): string {
  return `${t('itinerarios.parada.dia')} ${dia} · ${formatearFecha(fecha)}`;
}

/** `1. Plaza`: título de una parada de ruta. */
export function textoParadaRuta(orden: number, nombre: string): string {
  return `${orden}. ${nombre}`;
}

/** `Duración: 90 min · $50` para una parada de ruta. */
export function textoDetalleParadaRuta(
  duracionVisitaMin: number,
  costoPromedio: number,
): string {
  return `${t('itinerarios.parada.duracion')}: ${formatearDuracion(
    duracionVisitaMin,
  )} · ${formatearMxn(costoPromedio)}`;
}

/** `Llegada: 09:00`. */
export function textoLlegada(horaLlegada: string): string {
  return `${t('itinerarios.parada.llegada')}: ${horaLlegada}`;
}

/** `Duración: 60 min`. */
export function textoDuracionParada(duracionVisitaMin: number): string {
  return `${t('itinerarios.parada.duracion')}: ${formatearDuracion(
    duracionVisitaMin,
  )}`;
}

/** `Costo: $50`. */
export function textoCostoParada(costoMxn: number): string {
  return `${t('itinerarios.parada.costo')}: ${formatearMxn(costoMxn)}`;
}

/** `Traslado: 13.3 km · 20 min · $66.67`. */
export function textoTrasladoParada(
  traslado: Parameters<typeof textoTraslado>[0],
): string {
  return `${t('itinerarios.parada.traslado')}: ${textoTraslado(traslado)}`;
}

/** Etiqueta accesible del total del resultado. */
export function etiquetaTotal(total: string): string {
  return `${t('itinerarios.resultado.total')}: ${total}`;
}

/** Etiqueta accesible de la duración total. */
export function etiquetaDuracion(duracion: string): string {
  return `${t('itinerarios.resultado.duracionTotal')}: ${duracion}`;
}

/** `Calculado con datos de … 12 lugares guardados`. */
export function textoAvisoLocal(
  datosActualizadosA: string | undefined,
  candidatos: number,
  omitidos: number,
): string {
  const partes: string[] = [textoDatosLocales(datosActualizadosA)];
  if (candidatos > 0) {
    partes.push(
      `${t('itinerarios.resultado.candidatos')} ${candidatos} ${t(
        'itinerarios.resultado.lugaresGuardados',
      )}`,
    );
  }
  if (omitidos > 0) {
    partes.push(`${omitidos} ${t('itinerarios.resultado.omitidos')}`);
  }
  return partes.join(' ');
}
