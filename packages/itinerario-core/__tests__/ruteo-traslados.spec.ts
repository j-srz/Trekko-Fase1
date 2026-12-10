import type { Horario } from '@trekko/contracts';
import {
  CONFIG_ITINERARIO_POR_DEFECTO,
  generarItinerario,
  type ConfigItinerario,
  type ObtenerTramo,
  type PoiCandidato,
  type PreferenciasItinerario,
} from '../src';

const ABIERTO_24H: Horario = {
  lun: [['00:00', '24:00']],
  mar: [['00:00', '24:00']],
  mie: [['00:00', '24:00']],
  jue: [['00:00', '24:00']],
  vie: [['00:00', '24:00']],
  sab: [['00:00', '24:00']],
  dom: [['00:00', '24:00']],
};

const DOMINGO = '2026-11-29';

const CONFIG: ConfigItinerario = {
  ...CONFIG_ITINERARIO_POR_DEFECTO,
  factorRuta: 1,
};

function prefs(extra: Partial<PreferenciasItinerario> = {}): PreferenciasItinerario {
  return {
    municipioId: 1,
    fecha: DOMINGO,
    duracionMin: 600,
    presupuestoMxn: 2000,
    intereses: [],
    horaInicio: '09:00',
    incluirHospedaje: false,
    permitirDividirDias: false,
    ...extra,
  };
}

function poi(extra: Partial<PoiCandidato> & Pick<PoiCandidato, 'id'>): PoiCandidato {
  return {
    nombre: extra.id,
    categoriaSlug: 'atractivo',
    tipoGasto: 'acceso',
    lat: 21.88,
    lng: -102.3,
    costo: 0,
    duracionVisitaMin: 30,
    horario: ABIERTO_24H,
    puntuacionVisible: 4,
    ...extra,
  };
}

const DOS_POIS: PoiCandidato[] = [
  poi({ id: 'origen', lat: 21.88, puntuacionVisible: 5 }),
  poi({ id: 'destino', lat: 21.999909, puntuacionVisible: 4 }),
];

describe('itinerario-core — traslados reales y modo de transporte (OLA-3-B3)', () => {
  it('usa el traslado real cuando la matriz lo entrega y no lo marca estimado', () => {
    const obtenerTramo: ObtenerTramo = () => ({
      distanciaM: 5_000,
      duracionS: 600,
      polyline: 'abc123',
    });

    const resultado = generarItinerario({
      prefs: prefs(),
      candidatos: DOS_POIS,
      config: CONFIG,
      obtenerTramo,
    });

    const traslado = resultado.dias[0]?.paradas[1]?.traslado;
    expect(traslado).toMatchObject({
      m: 5_000,
      km: 5,
      min: 10,
      costoMxn: 25,
      estimado: false,
      polyline: 'abc123',
    });
    expect(resultado.distanciaTotalM).toBe(5_000);
  });

  it('usa el respaldo haversine × factor y lo marca estimado cuando falta el par', () => {
    const resultado = generarItinerario({
      prefs: prefs(),
      candidatos: DOS_POIS,
      config: CONFIG,
    });

    const traslado = resultado.dias[0]?.paradas[1]?.traslado;
    expect(traslado?.estimado).toBe(true);
    expect(traslado?.m).toBeGreaterThan(10_000);
    expect(traslado?.polyline).toBeUndefined();
    expect(resultado.distanciaTotalM).toBe(traslado?.m);
  });

  it('cobra la tarifa configurada por km solo en auto', () => {
    const obtenerTramo: ObtenerTramo = () => ({
      distanciaM: 10_000,
      duracionS: 600,
    });
    const auto = generarItinerario({
      prefs: prefs({ modoTransporte: 'auto' }),
      candidatos: DOS_POIS,
      config: { ...CONFIG, tarifaKm: 5 },
      obtenerTramo,
    });
    const caminando = generarItinerario({
      prefs: prefs({ modoTransporte: 'caminando' }),
      candidatos: DOS_POIS,
      config: { ...CONFIG, tarifaKm: 5 },
      obtenerTramo,
    });
    const bicicleta = generarItinerario({
      prefs: prefs({ modoTransporte: 'bicicleta' }),
      candidatos: DOS_POIS,
      config: { ...CONFIG, tarifaKm: 5 },
      obtenerTramo,
    });

    expect(auto.dias[0]?.paradas[1]?.traslado?.costoMxn).toBe(50);
    expect(caminando.dias[0]?.paradas[1]?.traslado?.costoMxn).toBe(0);
    expect(bicicleta.dias[0]?.paradas[1]?.traslado?.costoMxn).toBe(0);
    expect(auto.desglose.traslados).toBe(50);
    expect(caminando.desglose.traslados).toBe(0);
  });

  it('camina más lento que el auto con el mismo par y sin matriz', () => {
    const auto = generarItinerario({
      prefs: prefs({ modoTransporte: 'auto' }),
      candidatos: DOS_POIS,
      config: CONFIG,
    });
    const caminando = generarItinerario({
      prefs: prefs({ modoTransporte: 'caminando' }),
      candidatos: DOS_POIS,
      config: CONFIG,
    });

    const minAuto = auto.dias[0]?.paradas[1]?.traslado?.min ?? 0;
    const minCaminando = caminando.dias[0]?.paradas[1]?.traslado?.min ?? 0;
    expect(minCaminando).toBeGreaterThan(minAuto);
    expect(caminando.parametros.modoTransporte).toBe('caminando');
  });

  it('suma el buffer una vez por parada en la duración', () => {
    const sinBuffer = generarItinerario({
      prefs: prefs(),
      candidatos: DOS_POIS,
      config: { ...CONFIG, bufferParadaMin: 0 },
    });
    const conBuffer = generarItinerario({
      prefs: prefs(),
      candidatos: DOS_POIS,
      config: { ...CONFIG, bufferParadaMin: 10 },
    });

    expect(conBuffer.duracionTotalMin - sinBuffer.duracionTotalMin).toBe(20);
  });

  it('aplica la holgura de ruteo a la duración del tramo', () => {
    const obtenerTramo: ObtenerTramo = () => ({
      distanciaM: 40_000,
      duracionS: 3_600,
    });
    const base = generarItinerario({
      prefs: prefs(),
      candidatos: DOS_POIS,
      config: { ...CONFIG, factorDuracionRuteo: 1 },
      obtenerTramo,
    });
    const holgura = generarItinerario({
      prefs: prefs(),
      candidatos: DOS_POIS,
      config: { ...CONFIG, factorDuracionRuteo: 1.15 },
      obtenerTramo,
    });

    expect(base.dias[0]?.paradas[1]?.traslado?.min).toBe(60);
    expect(holgura.dias[0]?.paradas[1]?.traslado?.min).toBe(69);
  });

  it('mapea el modo legacy: a_pie → caminando y publico se conserva', () => {
    const aPie = generarItinerario({
      prefs: prefs({ medioTransporte: 'a_pie' }),
      candidatos: DOS_POIS,
      config: CONFIG,
    });
    const publico = generarItinerario({
      prefs: prefs({ medioTransporte: 'publico' }),
      candidatos: DOS_POIS,
      config: CONFIG,
    });
    const ambos = generarItinerario({
      prefs: prefs({
        medioTransporte: 'a_pie',
        modoTransporte: 'bicicleta',
      }),
      candidatos: DOS_POIS,
      config: CONFIG,
    });

    expect(aPie.parametros).toMatchObject({
      medioTransporte: 'a_pie',
      modoTransporte: 'caminando',
    });
    expect(aPie.dias[0]?.paradas[1]?.traslado?.costoMxn).toBe(0);
    expect(publico.parametros.medioTransporte).toBe('publico');
    expect(publico.parametros.modoTransporte).toBeUndefined();
    expect(publico.dias[0]?.paradas[1]?.traslado?.costoMxn).toBe(12);
    expect(ambos.parametros.modoTransporte).toBe('bicicleta');
  });

  it('no consulta la matriz en modo publico (respaldo legacy)', () => {
    let consultas = 0;
    const obtenerTramo: ObtenerTramo = () => {
      consultas += 1;
      return { distanciaM: 1_000, duracionS: 60 };
    };

    const resultado = generarItinerario({
      prefs: prefs({ medioTransporte: 'publico' }),
      candidatos: DOS_POIS,
      config: CONFIG,
      obtenerTramo,
    });

    expect(consultas).toBe(0);
    expect(resultado.dias[0]?.paradas[1]?.traslado?.estimado).toBe(true);
  });

  it('llama a la matriz solo con el modo y pares que el algoritmo evalúa', () => {
    const llamadas: string[] = [];
    const obtenerTramo: ObtenerTramo = (origen, destino, modo) => {
      llamadas.push(`${origen}:${destino}:${modo}`);
      return { distanciaM: 2_000, duracionS: 240 };
    };

    generarItinerario({
      prefs: prefs({ modoTransporte: 'bicicleta' }),
      candidatos: DOS_POIS,
      config: CONFIG,
      obtenerTramo,
    });

    expect(llamadas).toEqual(['origen:destino:bicicleta']);
  });
});
