import type {
  AdvertenciaItinerario,
  DesgloseCostos,
  Parada,
  SugerenciaItinerario,
} from '@trekko/contracts';
import { compararPorPuntuacion, calcularPuntuacion } from './puntuacion';
import {
  abreEnFecha,
  cabeVisita,
  fechaSiguiente,
  horaDeMinutos,
  minutosDeHora,
} from './horario';
import { haversineKm } from './distancia';
import type {
  ConfigItinerario,
  EntradaGenerador,
  ItinerarioPropuestaNucleo,
  PoiCandidato,
  PreferenciasItinerario,
} from './tipos';

/** Resultado de una parada antes de serializar al contrato. */
interface ParadaPlanificada {
  candidato: PoiCandidato;
  puntuacion: number;
  llegadaMin: number;
  /** `null` en la primera parada de cada día. */
  trasladoMetros: number | null;
  trasladoMinExacto: number;
}

interface DiaPlanificado {
  dia: number;
  fecha: string;
  paradas: ParadaPlanificada[];
}

interface Totales {
  costoCentavos: number;
  duracionMin: number;
  desgloseCentavos: Required<DesgloseCostos>;
}

function aCentavos(pesos: number): number {
  return Math.round(pesos * 100);
}

function aPesos(centavos: number): number {
  return Math.round(centavos) / 100;
}

function redondearDos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function duracionViajeMin(metros: number, config: ConfigItinerario): number {
  return ((metros / 1000) / config.velocidadKmh) * 60;
}

function costoViajeCentavos(
  metros: number,
  config: ConfigItinerario,
): number {
  return Math.round((metros / 1000) * config.tarifaKm * 100);
}

/**
 * Ordena un conjunto de candidatos: el de mayor puntuación abre y los demás
 * se encadenan por vecino más cercano, respetando ventanas de horario.
 */
function construirDia(
  seleccionados: readonly PoiCandidato[],
  puntuaciones: ReadonlyMap<string, number>,
  fecha: string,
  prefs: PreferenciasItinerario,
  config: ConfigItinerario,
): ParadaPlanificada[] {
  const disponibles = [...seleccionados];
  if (disponibles.length === 0) {
    return [];
  }

  const inicio = minutosDeHora(prefs.horaInicio) ?? 9 * 60;
  const ordenados = [...disponibles].sort((a, b) =>
    compararPorPuntuacion(
      { id: a.id, puntuacion: puntuaciones.get(a.id) ?? 0 },
      { id: b.id, puntuacion: puntuaciones.get(b.id) ?? 0 },
    ),
  );
  const primera = ordenados.find((candidato) =>
    cabeVisita(
      candidato.horario,
      fecha,
      inicio,
      candidato.duracionVisitaMin,
    ),
  );
  if (!primera) {
    return [];
  }

  const paradas: ParadaPlanificada[] = [];
  let actual = primera;
  let finActual = inicio + primera.duracionVisitaMin;
  paradas.push({
    candidato: primera,
    puntuacion: puntuaciones.get(primera.id) ?? 0,
    llegadaMin: inicio,
    trasladoMetros: null,
    trasladoMinExacto: 0,
  });
  disponibles.splice(disponibles.indexOf(primera), 1);

  while (disponibles.length > 0) {
    const opciones = disponibles
      .map((candidato) => {
        const metros =
          haversineKm(
            { lat: actual.lat, lng: actual.lng },
            { lat: candidato.lat, lng: candidato.lng },
          ) *
          1000 *
          config.factorRuta;
        const minutos = duracionViajeMin(metros, config);
        const llegada = finActual + minutos;
        return {
          candidato,
          metros,
          minutos,
          llegada,
          cabe: cabeVisita(
            candidato.horario,
            fecha,
            llegada,
            candidato.duracionVisitaMin,
          ),
        };
      })
      .filter((opcion) => opcion.cabe);

    if (opciones.length === 0) {
      break;
    }

    opciones.sort((a, b) => {
      if (a.metros !== b.metros) {
        return a.metros - b.metros;
      }
      return compararPorPuntuacion(
        { id: a.candidato.id, puntuacion: puntuaciones.get(a.candidato.id) ?? 0 },
        { id: b.candidato.id, puntuacion: puntuaciones.get(b.candidato.id) ?? 0 },
      );
    });

    const elegida = opciones[0];
    paradas.push({
      candidato: elegida.candidato,
      puntuacion: puntuaciones.get(elegida.candidato.id) ?? 0,
      llegadaMin: elegida.llegada,
      trasladoMetros: elegida.metros,
      trasladoMinExacto: elegida.minutos,
    });
    disponibles.splice(disponibles.indexOf(elegida.candidato), 1);
    actual = elegida.candidato;
    finActual = elegida.llegada + elegida.candidato.duracionVisitaMin;
  }

  return paradas;
}

/** Encadena una secuencia ya ordenada en un día nuevo (día 2). */
function construirDiaSecuencia(
  secuencia: readonly ParadaPlanificada[],
  fecha: string,
  prefs: PreferenciasItinerario,
  config: ConfigItinerario,
): ParadaPlanificada[] {
  const inicio = minutosDeHora(prefs.horaInicio) ?? 9 * 60;
  const resultado: ParadaPlanificada[] = [];
  let anterior: ParadaPlanificada | null = null;
  let finAnterior = inicio;

  for (const parada of secuencia) {
    if (!abreEnFecha(parada.candidato.horario, fecha)) {
      continue;
    }

    let metros: number | null = null;
    let minutos = 0;
    if (anterior) {
      metros =
        haversineKm(
          { lat: anterior.candidato.lat, lng: anterior.candidato.lng },
          { lat: parada.candidato.lat, lng: parada.candidato.lng },
        ) *
        1000 *
        config.factorRuta;
      minutos = duracionViajeMin(metros, config);
    }

    const llegada = finAnterior + minutos;
    if (
      !cabeVisita(
        parada.candidato.horario,
        fecha,
        llegada,
        parada.candidato.duracionVisitaMin,
      )
    ) {
      continue;
    }

    const nueva: ParadaPlanificada = {
      ...parada,
      llegadaMin: llegada,
      trasladoMetros: metros,
      trasladoMinExacto: minutos,
    };
    resultado.push(nueva);
    anterior = nueva;
    finAnterior = llegada + parada.candidato.duracionVisitaMin;
  }

  return resultado;
}

function calcularTotales(
  paradas: readonly ParadaPlanificada[],
  config: ConfigItinerario,
): Totales {
  const desgloseCentavos: Required<DesgloseCostos> = {
    accesos: 0,
    comida: 0,
    compras: 0,
    hospedaje: 0,
    traslados: 0,
  };

  let costoCentavos = 0;
  let duracion = 0;
  let kmTotales = 0;

  for (const parada of paradas) {
    const costo = aCentavos(parada.candidato.costo);
    costoCentavos += costo;

    switch (parada.candidato.tipoGasto) {
      case 'comida':
        desgloseCentavos.comida += costo;
        break;
      case 'compra':
        desgloseCentavos.compras += costo;
        break;
      case 'hospedaje':
        desgloseCentavos.hospedaje += costo;
        break;
      case 'acceso':
      case 'actividad':
      case 'otro':
      default:
        desgloseCentavos.accesos += costo;
        break;
    }

    // La pernocta no consume el presupuesto de duración de actividades.
    if (parada.candidato.tipoGasto !== 'hospedaje') {
      duracion += parada.candidato.duracionVisitaMin;
      if (parada.trasladoMetros !== null) {
        duracion += parada.trasladoMinExacto;
      }
    }

    if (parada.trasladoMetros !== null) {
      kmTotales += parada.trasladoMetros / 1000;
    }
  }

  const trasladosCentavos = Math.round(kmTotales * config.tarifaKm * 100);
  desgloseCentavos.traslados = trasladosCentavos;
  costoCentavos += trasladosCentavos;

  return {
    costoCentavos,
    duracionMin: Math.round(duracion),
    desgloseCentavos,
  };
}

function aParadaContrato(
  parada: ParadaPlanificada,
  indice: number,
  config: ConfigItinerario,
): Parada {
  const metros = parada.trasladoMetros;
  return {
    orden: indice + 1,
    poiId: parada.candidato.id,
    nombre: parada.candidato.nombre,
    categoriaSlug: parada.candidato.categoriaSlug,
    horaLlegada: horaDeMinutos(parada.llegadaMin),
    duracionVisitaMin: parada.candidato.duracionVisitaMin,
    costoMxn: parada.candidato.costo,
    traslado:
      metros === null
        ? null
        : {
            km: redondearDos(metros / 1000),
            min: Math.round(parada.trasladoMinExacto),
            costoMxn: aPesos(costoViajeCentavos(metros, config)),
          },
  };
}

function advertencia(
  codigo: AdvertenciaItinerario['codigo'],
  mensaje: string,
): AdvertenciaItinerario {
  return { codigo, mensaje };
}

/** Parada de menor puntuación primero (empate: id ascendente). */
function ordenarPeorPrimero(
  paradas: readonly ParadaPlanificada[],
): ParadaPlanificada[] {
  return [...paradas].sort((a, b) => {
    if (a.puntuacion !== b.puntuacion) {
      return a.puntuacion - b.puntuacion;
    }
    return a.candidato.id < b.candidato.id
      ? -1
      : a.candidato.id > b.candidato.id
        ? 1
        : 0;
  });
}

function sugerencia(
  tipo: SugerenciaItinerario['tipo'],
  mensaje: string,
  poiId?: string,
): SugerenciaItinerario {
  return poiId === undefined ? { tipo, mensaje } : { tipo, mensaje, poiId };
}

function resultadoVacio(
  prefs: PreferenciasItinerario,
  advertencias: AdvertenciaItinerario[],
): ItinerarioPropuestaNucleo {
  return {
    parametros: {
      municipioId: prefs.municipioId,
      fecha: prefs.fecha,
      duracionHoras: prefs.duracionMin / 60,
      presupuestoMxn: prefs.presupuestoMxn,
      intereses: [...prefs.intereses],
      incluirHospedaje: prefs.incluirHospedaje,
      permitirDividirDias: prefs.permitirDividirDias,
      horaInicio: prefs.horaInicio,
    },
    dias: [],
    costoTotalMxn: 0,
    duracionTotalMin: 0,
    desglose: {
      accesos: 0,
      comida: 0,
      compras: 0,
      hospedaje: 0,
      traslados: 0,
    },
    dentroDePresupuesto: true,
    advertencias,
    sugerencias: [],
  };
}

/**
 * Generador determinista de itinerarios (§3.9.2).
 *
 * Pasos: selección por intereses y día → puntuación → orden por vecino más
 * cercano → cálculo → ajuste de presupuesto → ajuste de duración → hospedaje.
 * No escribe en BD ni importa nada de Node/Nest/React.
 */
export function generarItinerario(
  entrada: EntradaGenerador,
): ItinerarioPropuestaNucleo {
  const { prefs, config } = entrada;
  const candidatos = entrada.candidatos.filter(
    (candidato) =>
      Number.isFinite(candidato.lat) &&
      Number.isFinite(candidato.lng) &&
      Number.isFinite(candidato.costo) &&
      candidato.duracionVisitaMin > 0,
  );

  const intereses = prefs.intereses.filter((slug) => slug.length > 0);
  const actividades = candidatos.filter(
    (candidato) =>
      candidato.tipoGasto !== 'hospedaje' &&
      (intereses.length === 0 || intereses.includes(candidato.categoriaSlug)),
  );

  const cerrados = actividades.filter(
    (candidato) => !abreEnFecha(candidato.horario, prefs.fecha),
  );
  const abiertos = actividades.filter((candidato) =>
    abreEnFecha(candidato.horario, prefs.fecha),
  );

  if (abiertos.length === 0) {
    const advertencias: AdvertenciaItinerario[] = [
      advertencia(
        'SIN_CANDIDATOS',
        'No hay POIs disponibles para los intereses y la fecha elegidos.',
      ),
    ];
    if (cerrados.length > 0) {
      advertencias.unshift(
        advertencia(
          'POI_CERRADO_OMITIDO',
          `${cerrados.length} POI(s) cerrados en la fecha se omitieron.`,
        ),
      );
    }
    return resultadoVacio(prefs, advertencias);
  }

  const puntuaciones = new Map<string, number>(
    abiertos.map((candidato) => [
      candidato.id,
      calcularPuntuacion(candidato, prefs, config),
    ]),
  );

  let seleccion = new Set(abiertos.map((candidato) => candidato.id));
  const candidatosPorId = new Map(
    abiertos.map((candidato) => [candidato.id, candidato]),
  );

  const construir = (ids: ReadonlySet<string>): ParadaPlanificada[] =>
    construirDia(
      [...ids]
        .map((id) => candidatosPorId.get(id))
        .filter((candidato): candidato is PoiCandidato => candidato !== undefined),
      puntuaciones,
      prefs.fecha,
      prefs,
      config,
    );

  let paradas = construir(seleccion);
  seleccion = new Set(paradas.map((parada) => parada.candidato.id));
  let totales = calcularTotales(paradas, config);
  const limitePresupuesto = aCentavos(prefs.presupuestoMxn);

  // Paso 5: ajuste de presupuesto por sustitución o eliminación.
  let iteraciones = 0;
  const maxIteraciones = abiertos.length + paradas.length + 10;
  while (
    totales.costoCentavos > limitePresupuesto &&
    paradas.length > 0 &&
    iteraciones < maxIteraciones
  ) {
    iteraciones += 1;
    const peor = ordenarPeorPrimero(paradas)[0];
    if (!peor) {
      break;
    }

    const libre = abiertos
      .filter(
        (candidato) =>
          !seleccion.has(candidato.id) &&
          candidato.categoriaSlug === peor.candidato.categoriaSlug &&
          aCentavos(candidato.costo) < aCentavos(peor.candidato.costo),
      )
      .sort((a, b) => {
        const porCosto = aCentavos(a.costo) - aCentavos(b.costo);
        if (porCosto !== 0) {
          return porCosto;
        }
        return compararPorPuntuacion(
          { id: a.id, puntuacion: puntuaciones.get(a.id) ?? 0 },
          { id: b.id, puntuacion: puntuaciones.get(b.id) ?? 0 },
        );
      });

    let aceptada: Set<string> | null = null;
    for (const sustituta of libre) {
      const prueba = new Set(seleccion);
      prueba.delete(peor.candidato.id);
      prueba.add(sustituta.id);
      const paradasPrueba = construir(prueba);
      const totalesPrueba = calcularTotales(paradasPrueba, config);
      if (totalesPrueba.costoCentavos < totales.costoCentavos) {
        seleccion = new Set(
          paradasPrueba.map((parada) => parada.candidato.id),
        );
        paradas = paradasPrueba;
        totales = totalesPrueba;
        aceptada = seleccion;
        break;
      }
    }

    if (aceptada) {
      continue;
    }

    if (paradas.length <= 1) {
      break;
    }

    const sinPeor = new Set(seleccion);
    sinPeor.delete(peor.candidato.id);
    const paradasSinPeor = construir(sinPeor);
    const totalesSinPeor = calcularTotales(paradasSinPeor, config);
    if (totalesSinPeor.costoCentavos >= totales.costoCentavos) {
      break;
    }
    seleccion = new Set(paradasSinPeor.map((parada) => parada.candidato.id));
    paradas = paradasSinPeor;
    totales = totalesSinPeor;
  }

  let dias: DiaPlanificado[] = [
    { dia: 1, fecha: prefs.fecha, paradas },
  ];
  const advertencias: AdvertenciaItinerario[] = [];
  const sugerencias: SugerenciaItinerario[] = [];

  if (cerrados.length > 0) {
    advertencias.push(
      advertencia(
        'POI_CERRADO_OMITIDO',
        `${cerrados.length} POI(s) cerrados en la fecha se omitieron.`,
      ),
    );
  }

  // Paso 6: ajuste de duración o división en dos días.
  if (totales.duracionMin > prefs.duracionMin && paradas.length > 0) {
    if (!prefs.permitirDividirDias) {
      let iteracionDuracion = 0;
      while (
        totales.duracionMin > prefs.duracionMin &&
        paradas.length > 0 &&
        iteracionDuracion <= abiertos.length + 2
      ) {
        iteracionDuracion += 1;
        const peor = ordenarPeorPrimero(paradas)[0];
        if (!peor) {
          break;
        }
        const sinPeor = new Set(paradas.map((parada) => parada.candidato.id));
        sinPeor.delete(peor.candidato.id);
        const nuevas = construir(sinPeor);
        const nuevosTotales = calcularTotales(nuevas, config);
        if (
          nuevas.length === paradas.length ||
          nuevosTotales.duracionMin >= totales.duracionMin
        ) {
          break;
        }
        paradas = nuevas;
        totales = nuevosTotales;
      }
      dias = [{ ...dias[0], paradas }];
      advertencias.push(
        advertencia(
          'DURACION_EXCEDIDA',
          'El itinerario no cabe en la duración solicitada y se recortaron paradas.',
        ),
      );
    } else {
      const dia1: ParadaPlanificada[] = [];
      let restantes: ParadaPlanificada[] = [];
      let acumulado = 0;
      for (let indice = 0; indice < paradas.length; indice += 1) {
        const parada = paradas[indice];
        const aporte =
          parada.candidato.duracionVisitaMin +
          (indice === 0 ? 0 : parada.trasladoMinExacto);
        if (acumulado + aporte <= prefs.duracionMin) {
          acumulado += aporte;
          dia1.push(parada);
        } else {
          restantes = paradas.slice(indice);
          break;
        }
      }

      if (restantes.length > 0) {
        const fechaDia2 = fechaSiguiente(prefs.fecha);
        const dia2 = construirDiaSecuencia(
          restantes,
          fechaDia2,
          prefs,
          config,
        );
        dias = [
          { dia: 1, fecha: prefs.fecha, paradas: dia1 },
          { dia: 2, fecha: fechaDia2, paradas: dia2 },
        ];
        paradas = [...dia1, ...dia2];
        totales = calcularTotales(paradas, config);
        if (dia2.length > 0) {
          sugerencias.push(
            sugerencia(
              'DIVIDIR_DOS_DIAS',
              'El itinerario se dividió en dos días para respetar la duración solicitada.',
            ),
          );
        }
        if (dia2.length < restantes.length) {
          advertencias.push(
            advertencia(
              'DURACION_EXCEDIDA',
              'Algunas paradas no caben en el segundo día y se omitieron.',
            ),
          );
        }
      }
    }
  }

  // Paso 7: hospedaje (máximo un POI, una noche).
  const necesitaHospedaje = prefs.incluirHospedaje || dias.length > 1;
  if (necesitaHospedaje && dias[0] && dias[0].paradas.length > 0) {
    const fechaHospedaje = dias[0].fecha;
    const hospedajes = candidatos
      .filter(
        (candidato) =>
          candidato.tipoGasto === 'hospedaje' &&
          abreEnFecha(candidato.horario, fechaHospedaje),
      )
      .map((candidato) => {
        const puntuacionHospedaje =
          config.pesos.interes +
          config.pesos.calificacion *
            ((candidato.puntuacionVisible ?? config.mediaGlobalC) / 5) +
          config.pesos.costo *
            (1 -
              (prefs.presupuestoMxn > 0
                ? Math.min(candidato.costo / prefs.presupuestoMxn, 1)
                : 1));
        return { candidato, puntuacion: puntuacionHospedaje };
      })
      .sort((a, b) =>
        compararPorPuntuacion(
          { id: a.candidato.id, puntuacion: a.puntuacion },
          { id: b.candidato.id, puntuacion: b.puntuacion },
        ),
      );

    const ultima = dias[0].paradas[dias[0].paradas.length - 1];
    if (ultima) {
      const finUltima =
        ultima.llegadaMin + ultima.candidato.duracionVisitaMin;
      for (const opcion of hospedajes) {
        const metros =
          haversineKm(
            { lat: ultima.candidato.lat, lng: ultima.candidato.lng },
            { lat: opcion.candidato.lat, lng: opcion.candidato.lng },
          ) *
          1000 *
          config.factorRuta;
        const minutos = duracionViajeMin(metros, config);
        const llegada = finUltima + minutos;
        if (
          !cabeVisita(
            opcion.candidato.horario,
            fechaHospedaje,
            llegada,
            opcion.candidato.duracionVisitaMin,
          )
        ) {
          continue;
        }

        const paradaHospedaje: ParadaPlanificada = {
          candidato: opcion.candidato,
          puntuacion: opcion.puntuacion,
          llegadaMin: llegada,
          trasladoMetros: metros,
          trasladoMinExacto: minutos,
        };
        const paradasConHospedaje = [...dias[0].paradas, paradaHospedaje];
        const totalesConHospedaje = calcularTotales(
          paradasConHospedaje,
          config,
        );
        if (totalesConHospedaje.costoCentavos > limitePresupuesto) {
          continue;
        }

        dias = [
          { ...dias[0], paradas: paradasConHospedaje },
          ...dias.slice(1),
        ];
        paradas = [...paradasConHospedaje, ...dias.slice(1).flatMap((dia) => dia.paradas)];
        totales = calcularTotales(paradas, config);
        break;
      }
    }
  }

  // Paso 8: sin paradas tras los ajustes.
  if (paradas.length === 0) {
    advertencias.push(
      advertencia(
        'SIN_CANDIDATOS',
        'No hay POIs disponibles para los intereses y la fecha elegidos.',
      ),
    );
    return resultadoVacio(prefs, advertencias);
  }

  const dentroDePresupuesto = totales.costoCentavos <= limitePresupuesto;
  if (!dentroDePresupuesto) {
    advertencias.push(
      advertencia(
        'PRESUPUESTO_EXCEDIDO',
        'El itinerario supera el presupuesto solicitado.',
      ),
    );
    const alternativa = abiertos
      .filter(
        (candidato) =>
          !paradas.some((parada) => parada.candidato.id === candidato.id) &&
          candidato.tipoGasto !== 'hospedaje',
      )
      .sort((a, b) => aCentavos(a.costo) - aCentavos(b.costo))[0];
    sugerencias.push(
      sugerencia(
        'ALTERNATIVA_ECONOMICA',
        'Prueba con una alternativa más económica.',
        alternativa?.id,
      ),
    );
  }

  const desglose: DesgloseCostos = {
    accesos: aPesos(totales.desgloseCentavos.accesos),
    comida: aPesos(totales.desgloseCentavos.comida),
    compras: aPesos(totales.desgloseCentavos.compras),
    hospedaje: aPesos(totales.desgloseCentavos.hospedaje),
    traslados: aPesos(totales.desgloseCentavos.traslados),
  };

  return {
    parametros: {
      municipioId: prefs.municipioId,
      fecha: prefs.fecha,
      duracionHoras: prefs.duracionMin / 60,
      presupuestoMxn: prefs.presupuestoMxn,
      intereses: [...prefs.intereses],
      incluirHospedaje: prefs.incluirHospedaje,
      permitirDividirDias: prefs.permitirDividirDias,
      horaInicio: prefs.horaInicio,
    },
    dias: dias.map((dia) => ({
      dia: dia.dia,
      fecha: dia.fecha,
      paradas: dia.paradas.map((parada, indice) =>
        aParadaContrato(parada, indice, config),
      ),
    })),
    costoTotalMxn: aPesos(totales.costoCentavos),
    duracionTotalMin: totales.duracionMin,
    desglose,
    dentroDePresupuesto,
    advertencias,
    sugerencias,
  };
}

export { calcularTotales as calcularTotalesParaPruebas };
