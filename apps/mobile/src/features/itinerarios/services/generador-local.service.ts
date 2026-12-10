/**
 * Generación local de itinerarios (FRONT-06 tarea 2).
 *
 * Usa `generarItinerario()` de `@trekko/itinerario-core` con los candidatos de
 * la caché local, para que servidor y app compartan el MISMO algoritmo. Nunca
 * reimplementa el generador aquí.
 *
 * "Usar esta ruta" conserva el orden publicado de la ruta y usa los helpers
 * puros del núcleo (haversine y horas); no llama a `generarItinerario` porque
 * ese algoritmo reordena por vecino más cercano y una ruta no debe alterarse.
 */
import type {
  CategoriaPublica,
  DesgloseCostos,
  Horario,
  ItinerarioPropuesta,
  ParametrosItinerario,
  Parada,
} from '@trekko/contracts';
import {
  CONFIG_ITINERARIO_POR_DEFECTO,
  generarItinerario,
  haversineKm,
  horaDeMinutos,
  minutosDeHora,
} from '@trekko/itinerario-core';
import type {
  ConfigItinerario,
  PoiCandidato,
  PreferenciasItinerario,
} from '@trekko/itinerario-core';

import { HORA_INICIO_POR_DEFECTO } from '@/core/config/itinerario';

import type { RutaVista } from '../types';

/** Subconjunto del modelo local que el generador necesita. */
export interface PoiLocalCandidato {
  id: string;
  nombre: string;
  categoriaSlug: string;
  municipioId: number;
  ubicacionLat: number;
  ubicacionLng: number;
  costoPromedio: number;
  puntuacionVisible: number | null;
  horarioJson: Horario | null;
  duracionVisitaMin: number | null;
}

export interface CandidatosLocales {
  candidatos: PoiCandidato[];
  /** POIs descartados por no tener horario, duración o categoría. */
  omitidos: number;
}

export interface EntradaGeneracionLocal {
  parametros: ParametrosItinerario;
  pois: readonly PoiLocalCandidato[];
  categorias: readonly CategoriaPublica[];
  /** ISO del último sync correcto; `null` si nunca se sincronizó. */
  datosActualizadosA: string | null;
  config?: ConfigItinerario;
}

export interface SalidaGeneracionLocal {
  propuesta: ItinerarioPropuesta;
  candidatos: number;
  omitidos: number;
}

export interface EntradaRutaLocal {
  ruta: RutaVista;
  pois: readonly PoiLocalCandidato[];
  categorias: readonly CategoriaPublica[];
  /** YYYY-MM-DD. */
  fecha: string;
  /** HH:mm; por defecto "09:00". */
  horaInicio: string;
  datosActualizadosA: string | null;
  config?: ConfigItinerario;
}

/** La ruta referencia POIs que la caché no puede resolver (sin conexión). */
export class ErrorRutaIncompleta extends Error {
  readonly codigo = 'RUTA_INCOMPLETA';

  constructor() {
    super('La ruta no se puede calcular sin datos completos de sus lugares.');
    this.name = 'ErrorRutaIncompleta';
  }
}

function redondearDos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function aCentavos(pesos: number): number {
  return Math.round(pesos * 100);
}

function aPesos(centavos: number): number {
  return Math.round(centavos) / 100;
}

function mapaCategorias(
  categorias: readonly CategoriaPublica[],
): Map<string, CategoriaPublica> {
  return new Map(categorias.map((categoria) => [categoria.slug, categoria]));
}

/**
 * Cruza POIs con categorías y descarta los que no pueden planificarse:
 * sin horario, sin duración o sin tipo de gasto. No inventa valores por defecto
 * (decisión F0606-06).
 */
export function construirCandidatos(
  pois: readonly PoiLocalCandidato[],
  categorias: readonly CategoriaPublica[],
): CandidatosLocales {
  const porSlug = mapaCategorias(categorias);
  const candidatos: PoiCandidato[] = [];
  let omitidos = 0;

  for (const poi of pois) {
    const categoria = porSlug.get(poi.categoriaSlug);
    const duracion = poi.duracionVisitaMin;
    if (!categoria || poi.horarioJson === null || duracion === null || duracion <= 0) {
      omitidos += 1;
      continue;
    }

    candidatos.push({
      id: poi.id,
      nombre: poi.nombre,
      categoriaSlug: poi.categoriaSlug,
      tipoGasto: categoria.tipoGasto,
      lat: poi.ubicacionLat,
      lng: poi.ubicacionLng,
      costo: Number.isFinite(poi.costoPromedio) ? poi.costoPromedio : 0,
      duracionVisitaMin: duracion,
      horario: poi.horarioJson,
      puntuacionVisible: poi.puntuacionVisible,
    });
  }

  return { candidatos, omitidos };
}

function aPreferencias(
  parametros: ParametrosItinerario,
): PreferenciasItinerario {
  return {
    municipioId: parametros.municipioId,
    fecha: parametros.fecha,
    duracionMin: Math.round(parametros.duracionHoras * 60),
    presupuestoMxn: parametros.presupuestoMxn,
    intereses: [...parametros.intereses],
    ambiente: parametros.ambiente,
    modoTransporte: parametros.modoTransporte,
    medioTransporte: parametros.medioTransporte,
    horaInicio: parametros.horaInicio ?? HORA_INICIO_POR_DEFECTO,
    incluirHospedaje: parametros.incluirHospedaje ?? false,
    permitirDividirDias: parametros.permitirDividirDias ?? false,
  };
}

function aPropuestaLocal(
  nucleo: ReturnType<typeof generarItinerario>,
  datosActualizadosA: string | null,
): ItinerarioPropuesta {
  return {
    ...nucleo,
    origen: 'local',
    ...(datosActualizadosA === null
      ? {}
      : { datosActualizadosA }),
  };
}

/** Genera con el núcleo puro usando la caché local. */
export function generarLocal(
  entrada: EntradaGeneracionLocal,
): SalidaGeneracionLocal {
  // La caché local guarda TODOS los municipios; el itinerario solo debe usar
  // los POIs del municipio elegido (con el catálogo ampliado esto es crítico).
  const delMunicipio = entrada.pois.filter(
    (poi) => poi.municipioId === entrada.parametros.municipioId,
  );
  const { candidatos, omitidos } = construirCandidatos(
    delMunicipio,
    entrada.categorias,
  );
  const nucleo = generarItinerario({
    prefs: aPreferencias(entrada.parametros),
    candidatos,
    config: entrada.config ?? CONFIG_ITINERARIO_POR_DEFECTO,
  });

  return {
    propuesta: aPropuestaLocal(nucleo, entrada.datosActualizadosA),
    candidatos: candidatos.length,
    omitidos,
  };
}

/**
 * Construye la propuesta de E-19 sin conexión respetando el orden publicado de
 * la ruta. Los importes usan la misma tarifa, velocidad y factor que el API; la
 * distancia es haversine (el servidor usa PostGIS), por lo que puede diferir en
 * centavos y E-13 la valida con sus tolerancias.
 */
export function generarDesdeRuta(entrada: EntradaRutaLocal): ItinerarioPropuesta {
  const config = entrada.config ?? CONFIG_ITINERARIO_POR_DEFECTO;
  // Igual que el respaldo de Ola 3: `factorSinuosidad` gana y `factorRuta`
  // queda como alias legacy de BACK-04.
  const factorSinuosidad = config.factorSinuosidad ?? config.factorRuta ?? 1.35;
  const paradas = [...entrada.ruta.paradas].sort((a, b) => a.orden - b.orden);
  if (paradas.length === 0) {
    throw new ErrorRutaIncompleta();
  }

  const poisPorId = new Map(entrada.pois.map((poi) => [poi.id, poi]));
  const categoriasPorSlug = mapaCategorias(entrada.categorias);
  const inicio = minutosDeHora(entrada.horaInicio) ?? 9 * 60;

  const desglose: DesgloseCostos = {
    accesos: 0,
    comida: 0,
    compras: 0,
    hospedaje: 0,
    traslados: 0,
  };

  let finAnterior = inicio;
  let duracionMin = 0;
  let costoCentavos = 0;
  let kmTotales = 0;
  let anterior: PoiLocalCandidato | null = null;

  const paradasContrato: Parada[] = paradas.map((parada, indice) => {
    const poi = poisPorId.get(parada.poiId);
    if (!poi) {
      throw new ErrorRutaIncompleta();
    }

    let km = 0;
    let minutosViaje = 0;
    if (anterior !== null) {
      km =
        haversineKm(
          { lat: anterior.ubicacionLat, lng: anterior.ubicacionLng },
          { lat: poi.ubicacionLat, lng: poi.ubicacionLng },
        ) * factorSinuosidad;
      minutosViaje = (km / config.velocidadKmh) * 60;
      kmTotales += km;
    }

    const llegada = indice === 0 ? inicio : finAnterior + minutosViaje;
    const costo = parada.costoPromedio;
    const tipoGasto =
      categoriasPorSlug.get(parada.categoriaSlug)?.tipoGasto ?? 'otro';

    costoCentavos += aCentavos(costo);
    switch (tipoGasto) {
      case 'comida':
        desglose.comida = redondearDos(desglose.comida + costo);
        break;
      case 'compra':
        desglose.compras = redondearDos(desglose.compras + costo);
        break;
      case 'hospedaje':
        desglose.hospedaje = redondearDos(desglose.hospedaje + costo);
        break;
      case 'acceso':
      case 'actividad':
      case 'otro':
      default:
        desglose.accesos = redondearDos(desglose.accesos + costo);
        break;
    }

    duracionMin += parada.duracionVisitaMin + minutosViaje;
    finAnterior = llegada + parada.duracionVisitaMin;
    anterior = poi;

    return {
      orden: indice + 1,
      poiId: parada.poiId,
      nombre: parada.nombre,
      categoriaSlug: parada.categoriaSlug,
      horaLlegada: horaDeMinutos(Math.round(llegada)),
      duracionVisitaMin: parada.duracionVisitaMin,
      costoMxn: costo,
      traslado:
        indice === 0
          ? null
          : {
              km: redondearDos(km),
              min: Math.round(minutosViaje),
              costoMxn: redondearDos(km * config.tarifaKm),
              m: Math.round(km * 1000),
              estimado: true,
            },
    };
  });

  const costoTraslados = aPesos(
    Math.round(kmTotales * config.tarifaKm * 100),
  );
  desglose.traslados = costoTraslados;
  const costoTotal = aPesos(
    costoCentavos + Math.round(costoTraslados * 100),
  );
  const duracionTotal = Math.round(duracionMin);

  return {
    parametros: {
      municipioId: entrada.ruta.municipioId,
      fecha: entrada.fecha,
      duracionHoras: Math.min(14, Math.max(1, Math.ceil(duracionTotal / 60))),
      presupuestoMxn: costoTotal > 0 ? costoTotal : 1,
      intereses: [],
      incluirHospedaje: false,
      permitirDividirDias: false,
      horaInicio: entrada.horaInicio,
      modoTransporte: 'auto',
    },
    dias: [
      {
        dia: 1,
        fecha: entrada.fecha,
        paradas: paradasContrato,
      },
    ],
    costoTotalMxn: costoTotal,
    duracionTotalMin: duracionTotal,
    distanciaTotalM: Math.round(kmTotales * 1000),
    desglose,
    dentroDePresupuesto: true,
    advertencias: [],
    sugerencias: [],
    origen: 'local',
    ...(entrada.datosActualizadosA === null
      ? {}
      : { datosActualizadosA: entrada.datosActualizadosA }),
  };
}
