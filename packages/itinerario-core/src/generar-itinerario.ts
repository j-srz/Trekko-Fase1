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
  ModoTramo,
  ObtenerTramo,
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
  /** `true` si el tramo usó el respaldo haversine (no la matriz real). */
  trasladoEstimado: boolean;
  trasladoPolyline?: string | null;
}

interface DiaPlanificado {
  dia: number;
  fecha: string;
  paradas: ParadaPlanificada[];
}

interface Totales {
  costoCentavos: number;
  duracionMin: number;
  distanciaM: number;
  desgloseCentavos: Required<DesgloseCostos>;
}

interface TramoCalculado {
  metros: number;
  minutos: number;
  estimado: boolean;
  polyline?: string | null;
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

/**
 * Resuelve el modo efectivo. `modoTransporte` gana sobre el legacy
 * `medioTransporte`; `a_pie` se conserva como `caminando` y `publico` sigue
 * usando el respaldo (sin matriz) para no romper clientes anteriores.
 */
function modoEfectivo(prefs: PreferenciasItinerario): ModoTramo {
  if (prefs.modoTransporte !== undefined) {
    return prefs.modoTransporte;
  }
  switch (prefs.medioTransporte) {
    case 'a_pie':
      return 'caminando';
    case 'publico':
      return 'publico';
    case 'auto':
    default:
      return 'auto';
  }
}

function velocidadTrasladoKmh(modo: ModoTramo, config: ConfigItinerario): number {
  switch (modo) {
    case 'caminando':
      return 4.5;
    case 'bicicleta':
      return 15;
    case 'publico':
      return 20;
    case 'auto':
    default:
      return config.velocidadKmh;
  }
}

/**
 * Factor de línea recta del respaldo. `factorRuta` (legacy) gana cuando está
 * presente; si no, se usa `factorSinuosidad` de Ola 3.
 */
function factorSinuosidad(config: ConfigItinerario): number {
  return config.factorRuta ?? config.factorSinuosidad ?? 1.3;
}

function factorDuracion(config: ConfigItinerario): number {
  return config.factorDuracionRuteo ?? 1;
}

function bufferParada(config: ConfigItinerario): number {
  return Math.max(0, config.bufferParadaMin ?? 0);
}

/**
 * Tramo entre dos candidatos: usa `traslado` real si existe y, si no, el
 * respaldo de la spec (haversine × factorSinuosidad ÷ velocidad). La holgura
 * `factorDuracionRuteo` se aplica a ambos para no mezclar criterios.
 */
function calcularTramo(
  desde: PoiCandidato,
  hasta: PoiCandidato,
  modo: ModoTramo,
  config: ConfigItinerario,
  obtenerTramo?: ObtenerTramo,
): TramoCalculado {
  if (modo !== 'publico' && obtenerTramo) {
    const real = obtenerTramo(desde.id, hasta.id, modo);
    if (
      real &&
      Number.isFinite(real.distanciaM) &&
      real.distanciaM >= 0 &&
      Number.isFinite(real.duracionS) &&
      real.duracionS >= 0
    ) {
      return {
        metros: real.distanciaM,
        minutos: (real.duracionS / 60) * factorDuracion(config),
        estimado: false,
        polyline: real.polyline ?? null,
      };
    }
  }

  const metros =
    haversineKm(
      { lat: desde.lat, lng: desde.lng },
      { lat: hasta.lat, lng: hasta.lng },
    ) *
    1000 *
    factorSinuosidad(config);
  const minutos =
    ((metros / 1000) / velocidadTrasladoKmh(modo, config)) *
    60 *
    factorDuracion(config);
  return { metros, minutos, estimado: true };
}

function costoViajeCentavos(
  metros: number,
  modo: ModoTramo,
  config: ConfigItinerario,
): number {
  if (modo === 'publico') {
    return 1200;
  }
  if (modo === 'caminando' || modo === 'bicicleta') {
    return 0;
  }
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
  obtenerTramo?: ObtenerTramo,
): ParadaPlanificada[] {
  const disponibles = [...seleccionados];
  if (disponibles.length === 0) {
    return [];
  }

  const modo = modoEfectivo(prefs);
  const buffer = bufferParada(config);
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
  let finActual = inicio + primera.duracionVisitaMin + buffer;
  paradas.push({
    candidato: primera,
    puntuacion: puntuaciones.get(primera.id) ?? 0,
    llegadaMin: inicio,
    trasladoMetros: null,
    trasladoMinExacto: 0,
    trasladoEstimado: false,
  });
  disponibles.splice(disponibles.indexOf(primera), 1);

  while (disponibles.length > 0) {
    const opciones = disponibles
      .map((candidato) => {
        const tramo = calcularTramo(
          actual,
          candidato,
          modo,
          config,
          obtenerTramo,
        );
        const llegada = finActual + tramo.minutos;
        return {
          candidato,
          tramo,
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
      if (a.tramo.metros !== b.tramo.metros) {
        return a.tramo.metros - b.tramo.metros;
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
      trasladoMetros: elegida.tramo.metros,
      trasladoMinExacto: elegida.tramo.minutos,
      trasladoEstimado: elegida.tramo.estimado,
      trasladoPolyline: elegida.tramo.polyline,
    });
    disponibles.splice(disponibles.indexOf(elegida.candidato), 1);
    actual = elegida.candidato;
    finActual = elegida.llegada + elegida.candidato.duracionVisitaMin + buffer;
  }

  return paradas;
}

/** Encadena una secuencia ya ordenada en un día nuevo (día 2). */
function construirDiaSecuencia(
  secuencia: readonly ParadaPlanificada[],
  fecha: string,
  prefs: PreferenciasItinerario,
  config: ConfigItinerario,
  limiteDuracionMin: number,
  obtenerTramo?: ObtenerTramo,
): ParadaPlanificada[] {
  const modo = modoEfectivo(prefs);
  const buffer = bufferParada(config);
  const inicio = minutosDeHora(prefs.horaInicio) ?? 9 * 60;
  const resultado: ParadaPlanificada[] = [];
  let anterior: ParadaPlanificada | null = null;
  let finAnterior = inicio;
  let duracionAcumulada = 0;

  for (const parada of secuencia) {
    if (!abreEnFecha(parada.candidato.horario, fecha)) {
      continue;
    }

    let tramo: TramoCalculado | null = null;
    if (anterior) {
      tramo = calcularTramo(
        anterior.candidato,
        parada.candidato,
        modo,
        config,
        obtenerTramo,
      );
    }

    const minutos = tramo?.minutos ?? 0;
    const llegada = finAnterior + minutos;
    const duracionParada = parada.candidato.duracionVisitaMin + minutos + buffer;
    if (duracionAcumulada + duracionParada > limiteDuracionMin) {
      continue;
    }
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
      trasladoMetros: tramo?.metros ?? null,
      trasladoMinExacto: minutos,
      trasladoEstimado: tramo?.estimado ?? false,
      trasladoPolyline: tramo?.polyline,
    };
    resultado.push(nueva);
    anterior = nueva;
    finAnterior = llegada + parada.candidato.duracionVisitaMin + buffer;
    duracionAcumulada += duracionParada;
  }

  return resultado;
}

function calcularTotales(
  paradas: readonly ParadaPlanificada[],
  config: ConfigItinerario,
  modo: ModoTramo,
): Totales {
  const desgloseCentavos: Required<DesgloseCostos> = {
    accesos: 0,
    comida: 0,
    compras: 0,
    hospedaje: 0,
    traslados: 0,
  };

  const buffer = bufferParada(config);
  let costoCentavos = 0;
  let duracion = 0;
  let kilometrosTraslado = 0;
  let distanciaM = 0;
  let cantidadTramos = 0;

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
      duracion += parada.candidato.duracionVisitaMin + buffer;
      if (parada.trasladoMetros !== null) {
        duracion += parada.trasladoMinExacto;
      }
    }

    if (parada.trasladoMetros !== null) {
      kilometrosTraslado += parada.trasladoMetros / 1000;
      distanciaM += parada.trasladoMetros;
      cantidadTramos += 1;
    }
  }

  const trasladosCentavos =
    modo === 'publico'
      ? cantidadTramos * 1200
      : modo === 'caminando' || modo === 'bicicleta'
        ? 0
        : Math.round(kilometrosTraslado * config.tarifaKm * 100);
  desgloseCentavos.traslados = trasladosCentavos;
  costoCentavos += trasladosCentavos;

  return {
    costoCentavos,
    duracionMin: Math.round(duracion),
    distanciaM: Math.round(distanciaM),
    desgloseCentavos,
  };
}

function aParadaContrato(
  parada: ParadaPlanificada,
  indice: number,
  config: ConfigItinerario,
  modo: ModoTramo,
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
            costoMxn: aPesos(
              costoViajeCentavos(metros, modo, config),
            ),
            m: Math.round(metros),
            estimado: parada.trasladoEstimado,
            ...(parada.trasladoPolyline
              ? { polyline: parada.trasladoPolyline }
              : {}),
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

function coincideAmbiente(
  categoriaSlug: string,
  ambiente: PreferenciasItinerario['ambiente'],
): boolean {
  if (!ambiente || ambiente === 'combinado') {
    return true;
  }

  const aireLibre = categoriaSlug === 'aventura';
  const bajoTecho = ['restaurante', 'hospedaje', 'artesania'].includes(
    categoriaSlug,
  );
  const ambiguo = !aireLibre && !bajoTecho;
  return ambiguo || (ambiente === 'aire_libre' ? aireLibre : bajoTecho);
}

function parametrosDeSalida(
  prefs: PreferenciasItinerario,
): ItinerarioPropuestaNucleo['parametros'] {
  const modo = modoEfectivo(prefs);
  return {
    municipioId: prefs.municipioId,
    fecha: prefs.fecha,
    duracionHoras: prefs.duracionMin / 60,
    presupuestoMxn: prefs.presupuestoMxn,
    intereses: [...prefs.intereses],
    incluirHospedaje: prefs.incluirHospedaje,
    permitirDividirDias: prefs.permitirDividirDias,
    horaInicio: prefs.horaInicio,
    ...(prefs.ambiente === undefined ? {} : { ambiente: prefs.ambiente }),
    // `publico` no es un modo de Ola 3: se conserva solo como legacy.
    ...(modo === 'publico' ? {} : { modoTransporte: modo }),
    ...(prefs.medioTransporte === undefined
      ? {}
      : { medioTransporte: prefs.medioTransporte }),
  };
}

function resultadoVacio(
  prefs: PreferenciasItinerario,
  advertencias: AdvertenciaItinerario[],
): ItinerarioPropuestaNucleo {
  return {
    parametros: parametrosDeSalida(prefs),
    dias: [],
    costoTotalMxn: 0,
    duracionTotalMin: 0,
    distanciaTotalM: 0,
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
  const { prefs, config, obtenerTramo } = entrada;
  const modo = modoEfectivo(prefs);
  const candidatos = entrada.candidatos.filter(
    (candidato) =>
      Number.isFinite(candidato.lat) &&
      Number.isFinite(candidato.lng) &&
      Number.isFinite(candidato.costo) &&
      candidato.costo >= 0 &&
      candidato.duracionVisitaMin > 0,
  );

  const intereses = prefs.intereses.filter((slug) => slug.length > 0);
  const actividades = candidatos.filter(
    (candidato) =>
      candidato.tipoGasto !== 'hospedaje' &&
      (intereses.length === 0 || intereses.includes(candidato.categoriaSlug)) &&
      coincideAmbiente(candidato.categoriaSlug, prefs.ambiente),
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
      obtenerTramo,
    );

  let paradas = construir(seleccion);
  seleccion = new Set(paradas.map((parada) => parada.candidato.id));
  let totales = calcularTotales(paradas, config, modo);
  const limitePresupuesto = aCentavos(prefs.presupuestoMxn);
  let presupuestoLimitado = totales.costoCentavos > limitePresupuesto;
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

  if (paradas.length === 0) {
    advertencias.push(
      advertencia(
        'SIN_CANDIDATOS',
        'No hay POIs disponibles que se ajusten al ambiente, los intereses y la fecha elegidos.',
      ),
    );
    return resultadoVacio(prefs, advertencias);
  }

  // Paso 5: ajuste de presupuesto por sustitución o eliminación.
  let iteraciones = 0;
  const maxIteraciones = abiertos.length * 2 + 10;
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
      const totalesPrueba = calcularTotales(paradasPrueba, config, modo);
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

    const sinPeor = new Set(seleccion);
    sinPeor.delete(peor.candidato.id);
    const paradasSinPeor = construir(sinPeor);
    const totalesSinPeor = calcularTotales(paradasSinPeor, config, modo);
    if (paradasSinPeor.length === paradas.length) {
      break;
    }
    seleccion = new Set(paradasSinPeor.map((parada) => parada.candidato.id));
    paradas = paradasSinPeor;
    totales = totalesSinPeor;
  }

  if (totales.costoCentavos > limitePresupuesto) {
    presupuestoLimitado = true;
    paradas = [];
    seleccion.clear();
  }

  if (paradas.length === 0) {
    advertencias.push(
      advertencia(
        'PRESUPUESTO_LIMITADO',
        'El presupuesto no alcanza para una combinación de paradas y traslados.',
      ),
    );
    return resultadoVacio(prefs, advertencias);
  }

  let dias: DiaPlanificado[];

  // Paso 6: la duración limita el total de todas las jornadas.
  const paradasConPresupuesto = paradas;
  const limitarUnDia = (): ParadaPlanificada[] => {
    let resultado = [...paradasConPresupuesto];
    let total = calcularTotales(resultado, config, modo);
    let intentosDuracion = 0;
    while (
      total.duracionMin > prefs.duracionMin &&
      resultado.length > 0 &&
      intentosDuracion < abiertos.length + 1
    ) {
      intentosDuracion += 1;
      const peor = ordenarPeorPrimero(resultado)[0];
      if (!peor) {
        break;
      }
      const ids = new Set(
        resultado.map((parada) => parada.candidato.id),
      );
      ids.delete(peor.candidato.id);
      resultado = construir(ids);
      total = calcularTotales(resultado, config, modo);
    }
    return resultado;
  };

  const paradasUnDia = limitarUnDia();
  const totalesUnDia = calcularTotales(paradasUnDia, config, modo);
  paradas = paradasUnDia;
  totales = totalesUnDia;
  dias = [{ dia: 1, fecha: prefs.fecha, paradas }];

  const maxDia1 = Math.floor(prefs.duracionMin / 2);
  const maxDia2 = Math.ceil(prefs.duracionMin / 2);
  if (
    prefs.permitirDividirDias &&
    calcularTotales(paradasConPresupuesto, config, modo).duracionMin > maxDia1
  ) {
    let prefijoDia1: ParadaPlanificada[] = [];
    let restantes: ParadaPlanificada[] = [];
    const buffer = bufferParada(config);
    let acumuladoDia1 = 0;
    for (let indice = 0; indice < paradasConPresupuesto.length; indice += 1) {
      const parada = paradasConPresupuesto[indice];
      const aporte =
        parada.candidato.duracionVisitaMin +
        buffer +
        (indice === 0 ? 0 : parada.trasladoMinExacto);
      if (acumuladoDia1 + aporte > maxDia1) {
        restantes = paradasConPresupuesto.slice(indice);
        break;
      }
      acumuladoDia1 += aporte;
      prefijoDia1.push(parada);
    }

    if (restantes.length > 0) {
      const fechaDia2 = fechaSiguiente(prefs.fecha);
      prefijoDia1 = construirDiaSecuencia(
        prefijoDia1,
        prefs.fecha,
        prefs,
        config,
        maxDia1,
        obtenerTramo,
      );
      const dia2 = construirDiaSecuencia(
        restantes,
        fechaDia2,
        prefs,
        config,
        maxDia2,
        obtenerTramo,
      );
      const paradasDosDias = [...prefijoDia1, ...dia2];
      const totalesDosDias = calcularTotales(paradasDosDias, config, modo);
      if (
        prefijoDia1.length > 0 &&
        dia2.length > 0 &&
        totalesDosDias.duracionMin <= prefs.duracionMin &&
        paradasDosDias.length >= paradasUnDia.length
      ) {
        dias = [
          { dia: 1, fecha: prefs.fecha, paradas: prefijoDia1 },
          { dia: 2, fecha: fechaDia2, paradas: dia2 },
        ];
        paradas = paradasDosDias;
        totales = totalesDosDias;
        sugerencias.push(
          sugerencia(
            'DIVIDIR_DOS_DIAS',
            'El itinerario se repartió en dos jornadas equilibradas dentro de la duración total.',
          ),
        );
      }
    }
  }

  if (paradas.length < paradasConPresupuesto.length) {
    advertencias.push(
      advertencia(
        'DURACION_LIMITADA',
        'Se omitieron paradas para que la duración total no supere el límite.',
      ),
    );
  }

  // Paso 7: hospedaje (máximo un POI, una noche).
  const necesitaHospedaje = prefs.incluirHospedaje || dias.length > 1;
  let hospedajeOmitidoPorPresupuesto = false;
  let hospedajeAgregado = false;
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
        ultima.llegadaMin +
        ultima.candidato.duracionVisitaMin +
        bufferParada(config);
      for (const opcion of hospedajes) {
        const tramo = calcularTramo(
          ultima.candidato,
          opcion.candidato,
          modo,
          config,
          obtenerTramo,
        );
        const llegada = finUltima + tramo.minutos;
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
          trasladoMetros: tramo.metros,
          trasladoMinExacto: tramo.minutos,
          trasladoEstimado: tramo.estimado,
          trasladoPolyline: tramo.polyline,
        };
        const paradasConHospedaje = [...dias[0].paradas, paradaHospedaje];
        const todasLasParadasConHospedaje = [
          ...paradasConHospedaje,
          ...dias.slice(1).flatMap((dia) => dia.paradas),
        ];
        const totalesConHospedaje = calcularTotales(
          todasLasParadasConHospedaje,
          config,
          modo,
        );
        if (totalesConHospedaje.costoCentavos > limitePresupuesto) {
          hospedajeOmitidoPorPresupuesto = true;
          continue;
        }

        dias = [
          { ...dias[0], paradas: paradasConHospedaje },
          ...dias.slice(1),
        ];
        paradas = todasLasParadasConHospedaje;
        totales = calcularTotales(paradas, config, modo);
        hospedajeAgregado = true;
        break;
      }
    }
  }

  if (hospedajeOmitidoPorPresupuesto && !hospedajeAgregado) {
    presupuestoLimitado = true;
  }

  if (presupuestoLimitado) {
    advertencias.push(
      advertencia(
        'PRESUPUESTO_LIMITADO',
        'Se ajustaron u omitieron paradas para no superar el presupuesto.',
      ),
    );
  }

  // Paso 8: sin paradas tras los ajustes.
  if (paradas.length === 0) {
    return resultadoVacio(prefs, advertencias);
  }

  if (
    totales.costoCentavos > limitePresupuesto ||
    totales.duracionMin > prefs.duracionMin
  ) {
    advertencias.push(
      advertencia(
        totales.costoCentavos > limitePresupuesto
          ? 'PRESUPUESTO_LIMITADO'
          : 'DURACION_LIMITADA',
        'No fue posible ajustar el itinerario dentro de los límites solicitados.',
      ),
    );
    return resultadoVacio(prefs, advertencias);
  }

  const desglose: DesgloseCostos = {
    accesos: aPesos(totales.desgloseCentavos.accesos),
    comida: aPesos(totales.desgloseCentavos.comida),
    compras: aPesos(totales.desgloseCentavos.compras),
    hospedaje: aPesos(totales.desgloseCentavos.hospedaje),
    traslados: aPesos(totales.desgloseCentavos.traslados),
  };

  return {
    parametros: parametrosDeSalida(prefs),
    dias: dias.map((dia) => ({
      dia: dia.dia,
      fecha: dia.fecha,
      paradas: dia.paradas.map((parada, indice) =>
        aParadaContrato(parada, indice, config, modo),
      ),
    })),
    costoTotalMxn: aPesos(totales.costoCentavos),
    duracionTotalMin: totales.duracionMin,
    distanciaTotalM: totales.distanciaM,
    desglose,
    dentroDePresupuesto: true,
    advertencias,
    sugerencias,
  };
}
