import type { Horario } from '@trekko/contracts';
import {
  CONFIG_ITINERARIO_POR_DEFECTO,
  generarItinerario,
  type ConfigItinerario,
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

const CERRADO_DOMINGO: Horario = {
  lun: [['09:00', '18:00']],
  mar: [['09:00', '18:00']],
  mie: [['09:00', '18:00']],
  jue: [['09:00', '18:00']],
  vie: [['09:00', '18:00']],
  sab: [['09:00', '14:00']],
  dom: [],
};

/** 2026-11-29 es domingo. */
const DOMINGO = '2026-11-29';

const CONFIG: ConfigItinerario = {
  ...CONFIG_ITINERARIO_POR_DEFECTO,
  factorRuta: 1,
};

function prefs(extra: Partial<PreferenciasItinerario> = {}): PreferenciasItinerario {
  return {
    municipioId: 1,
    fecha: DOMINGO,
    duracionMin: 330,
    presupuestoMxn: 1000,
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
    duracionVisitaMin: 60,
    horario: ABIERTO_24H,
    puntuacionVisible: 4,
    ...extra,
  };
}

/**
 * Fixture del caso Tabla 27 (BACK-04 §6.1):
 * plaza 0 $/60 min, mirador 50 $/90, comida 250 $/75, artesanías 150 $/45,
 * 40 km totales de traslado y dos POIs cerrados en domingo.
 * Latitudes separadas ~13.333 km para sumar 40 km en línea recta.
 */
const TABLA_27: PoiCandidato[] = [
  poi({
    id: 'a-plaza',
    nombre: 'Plaza',
    categoriaSlug: 'atractivo',
    tipoGasto: 'acceso',
    lat: 21.88,
    lng: -102.3,
    costo: 0,
    duracionVisitaMin: 60,
    puntuacionVisible: 5,
  }),
  poi({
    id: 'b-mirador',
    nombre: 'Mirador',
    categoriaSlug: 'atractivo',
    tipoGasto: 'acceso',
    lat: 21.999909,
    lng: -102.3,
    costo: 50,
    duracionVisitaMin: 90,
    puntuacionVisible: 4.5,
  }),
  poi({
    id: 'c-comida',
    nombre: 'Comida',
    categoriaSlug: 'restaurante',
    tipoGasto: 'comida',
    lat: 22.119818,
    lng: -102.3,
    costo: 250,
    duracionVisitaMin: 75,
    puntuacionVisible: 4.8,
  }),
  poi({
    id: 'd-artesanias',
    nombre: 'Artesanías',
    categoriaSlug: 'artesania',
    tipoGasto: 'compra',
    lat: 22.239727,
    lng: -102.3,
    costo: 150,
    duracionVisitaMin: 45,
    puntuacionVisible: 4,
  }),
  poi({
    id: 'e-cerrado',
    nombre: 'Cerrado domingo A',
    categoriaSlug: 'atractivo',
    tipoGasto: 'actividad',
    lat: 21.8801,
    lng: -102.3001,
    costo: 1,
    puntuacionVisible: 5,
    horario: CERRADO_DOMINGO,
  }),
  poi({
    id: 'f-cerrado',
    nombre: 'Cerrado domingo B',
    categoriaSlug: 'restaurante',
    tipoGasto: 'comida',
    lat: 21.8802,
    lng: -102.3002,
    costo: 1,
    puntuacionVisible: 5,
    horario: CERRADO_DOMINGO,
  }),
];

describe('itinerario-core — generador', () => {
  it('reproduce el caso Tabla 27: $650 y 330 min', () => {
    const resultado = generarItinerario({
      prefs: prefs(),
      candidatos: TABLA_27,
      config: CONFIG,
    });

    expect(resultado.dias).toHaveLength(1);
    expect(resultado.dias[0].paradas.map((parada) => parada.poiId)).toEqual([
      'a-plaza',
      'b-mirador',
      'c-comida',
      'd-artesanias',
    ]);
    expect(resultado.dias[0].paradas.map((parada) => parada.horaLlegada)).toEqual([
      '09:00',
      '10:20',
      '12:10',
      '13:45',
    ]);
    expect(resultado.costoTotalMxn).toBe(650);
    expect(resultado.duracionTotalMin).toBe(330);
    expect(resultado.desglose).toEqual({
      accesos: 50,
      comida: 250,
      compras: 150,
      hospedaje: 0,
      traslados: 200,
    });
    expect(resultado.dentroDePresupuesto).toBe(true);
    expect(resultado.advertencias.map((advertencia) => advertencia.codigo)).toContain(
      'POI_CERRADO_OMITIDO',
    );
  });

  it('planifica con 100 candidatos sin duplicar paradas ni fallar', () => {
    const candidatos = Array.from({ length: 100 }, (_, indice) =>
      poi({
        id: `poi-${indice}`,
        nombre: `Lugar ${indice}`,
        categoriaSlug: indice % 3 === 0 ? 'restaurante' : 'atractivo',
        tipoGasto: indice % 3 === 0 ? 'comida' : 'acceso',
        lat: 21.88 + (indice % 10) * 0.001,
        lng: -102.3 + Math.floor(indice / 10) * 0.001,
        costo: indice % 4 === 0 ? 120 : 0,
        duracionVisitaMin: 45,
        puntuacionVisible: Number((4.9 - (indice % 10) * 0.1).toFixed(1)),
      }),
    );

    const resultado = generarItinerario({
      prefs: prefs({ duracionMin: 600, presupuestoMxn: 5000 }),
      candidatos,
      config: CONFIG,
    });

    const ids = resultado.dias.flatMap((dia) =>
      dia.paradas.map((parada) => parada.poiId),
    );
    expect(ids.length).toBeGreaterThanOrEqual(3);
    expect(new Set(ids).size).toBe(ids.length);
    expect(resultado.dias).toHaveLength(1);
  });

  it('sustituye una parada por otra más barata de la misma categoría', () => {
    const cercanos: PoiCandidato[] = [
      poi({
        id: 'plaza',
        categoriaSlug: 'atractivo',
        costo: 0,
        puntuacionVisible: 5,
        duracionVisitaMin: 30,
      }),
      poi({
        id: 'caro',
        categoriaSlug: 'restaurante',
        tipoGasto: 'comida',
        costo: 500,
        puntuacionVisible: 4.9,
        duracionVisitaMin: 30,
        lng: -102.30001,
      }),
      poi({
        id: 'barato',
        categoriaSlug: 'restaurante',
        tipoGasto: 'comida',
        costo: 100,
        puntuacionVisible: 3,
        duracionVisitaMin: 30,
        lng: -102.30002,
      }),
    ];

    const resultado = generarItinerario({
      prefs: prefs({ presupuestoMxn: 300, duracionMin: 300 }),
      candidatos: cercanos,
      config: CONFIG,
    });

    const ids = resultado.dias.flatMap((dia) =>
      dia.paradas.map((parada) => parada.poiId),
    );
    expect(ids).toContain('barato');
    expect(ids).not.toContain('caro');
    expect(resultado.dentroDePresupuesto).toBe(true);
    expect(resultado.costoTotalMxn).toBeLessThanOrEqual(300);
  });

  it('no supera un presupuesto insuficiente y deja el resultado vacío', () => {
    const unico = poi({
      id: 'unico',
      costo: 100,
      puntuacionVisible: 5,
    });

    const resultado = generarItinerario({
      prefs: prefs({ presupuestoMxn: 10 }),
      candidatos: [unico],
      config: CONFIG,
    });

    expect(resultado.dentroDePresupuesto).toBe(true);
    expect(resultado.costoTotalMxn).toBeLessThanOrEqual(10);
    expect(resultado.dias.flatMap((dia) => dia.paradas)).toHaveLength(0);
    expect(resultado.advertencias.map((item) => item.codigo)).toContain(
      'PRESUPUESTO_LIMITADO',
    );
  });

  it('recorta paradas si no caben en la duración', () => {
    const cercanos = [1, 2, 3].map((indice) =>
      poi({
        id: `poi-${indice}`,
        duracionVisitaMin: 60,
        puntuacionVisible: 5 - indice * 0.1,
        lng: -102.3 + indice * 0.00001,
      }),
    );

    const resultado = generarItinerario({
      prefs: prefs({ duracionMin: 120 }),
      candidatos: cercanos,
      config: CONFIG,
    });

    const paradas = resultado.dias.flatMap((dia) => dia.paradas);
    expect(paradas).toHaveLength(2);
    expect(resultado.advertencias.map((item) => item.codigo)).toContain(
      'DURACION_LIMITADA',
    );
  });

  it('reparte equilibradamente en dos días sin duplicar la duración máxima total', () => {
    const cercanos = [1, 2, 3, 4].map((indice) =>
      poi({
        id: `poi-${indice}`,
        duracionVisitaMin: 60,
        puntuacionVisible: 5 - indice * 0.1,
        lng: -102.3 + indice * 0.00001,
      }),
    );

    const resultado = generarItinerario({
      prefs: prefs({ duracionMin: 300, permitirDividirDias: true }),
      candidatos: cercanos,
      config: CONFIG,
    });

    expect(resultado.dias).toHaveLength(2);
    expect(resultado.dias[0].fecha).toBe(DOMINGO);
    expect(resultado.dias[1].fecha).toBe('2026-11-30');
    expect(resultado.dias.map((dia) => dia.paradas.length)).toEqual([2, 2]);
    expect(resultado.duracionTotalMin).toBeLessThanOrEqual(300);
    expect(
      resultado.dias.map((dia) =>
        dia.paradas.reduce(
          (suma, parada) =>
            suma + parada.duracionVisitaMin + (parada.traslado?.min ?? 0),
          0,
        ),
      ),
    ).toEqual([120, 120]);
    expect(resultado.sugerencias.map((item) => item.tipo)).toContain(
      'DIVIDIR_DOS_DIAS',
    );
  });

  it('filtra por ambiente y estima tiempos/costos según el transporte', () => {
    const candidatos = [
      poi({ id: 'aventura', categoriaSlug: 'aventura', tipoGasto: 'actividad' }),
      poi({
        id: 'restaurante',
        categoriaSlug: 'restaurante',
        tipoGasto: 'comida',
        lat: 21.88,
        lng: -102.25,
      }),
    ];
    const entrada = {
      candidatos,
      config: CONFIG,
    };
    const aireLibre = generarItinerario({
      ...entrada,
      prefs: prefs({ ambiente: 'aire_libre' }),
    });
    const auto = generarItinerario({
      ...entrada,
      prefs: prefs({
        ambiente: 'combinado',
        medioTransporte: 'auto',
        duracionMin: 300,
      }),
    });
    const publico = generarItinerario({
      ...entrada,
      prefs: prefs({
        ambiente: 'combinado',
        medioTransporte: 'publico',
        duracionMin: 300,
      }),
    });
    const aPie = generarItinerario({
      ...entrada,
      prefs: prefs({
        ambiente: 'combinado',
        medioTransporte: 'a_pie',
        duracionMin: 300,
      }),
    });

    expect(aireLibre.dias.flatMap((dia) => dia.paradas).map((parada) => parada.poiId))
      .toContain('aventura');
    expect(aireLibre.dias.flatMap((dia) => dia.paradas).map((parada) => parada.poiId))
      .not.toContain('restaurante');
    const trasladoAuto = auto.dias[0].paradas[1].traslado;
    const trasladoPublico = publico.dias[0].paradas[1].traslado;
    const trasladoAPie = aPie.dias[0].paradas[1].traslado;
    expect(trasladoAuto).not.toBeNull();
    expect(trasladoPublico).not.toBeNull();
    expect(trasladoAPie).not.toBeNull();
    expect(trasladoAuto!.min).toBeLessThan(trasladoPublico!.min);
    expect(trasladoPublico!.min).toBeLessThan(trasladoAPie!.min);
    expect(trasladoAuto!.costoMxn).toBeGreaterThan(trasladoPublico!.costoMxn);
    expect(trasladoPublico!.costoMxn).toBe(12);
    expect(trasladoAPie!.costoMxn).toBe(0);
  });

  it('añade el hospedaje de una noche si cabe en el presupuesto', () => {
    const plaza = poi({ id: 'plaza', costo: 0 });
    const hotel = poi({
      id: 'hotel',
      categoriaSlug: 'hospedaje',
      tipoGasto: 'hospedaje',
      costo: 300,
      duracionVisitaMin: 60,
    });

    const resultado = generarItinerario({
      prefs: prefs({ incluirHospedaje: true }),
      candidatos: [plaza, hotel],
      config: CONFIG,
    });

    const paradas = resultado.dias[0].paradas;
    expect(paradas).toHaveLength(2);
    expect(paradas[1].poiId).toBe('hotel');
    expect(resultado.desglose.hospedaje).toBe(300);
    // La pernocta no consume el presupuesto de duración de actividades.
    expect(resultado.duracionTotalMin).toBe(60);
    expect(resultado.costoTotalMxn).toBe(300);
  });

  it('devuelve SIN_CANDIDATOS sin candidatos', () => {
    const resultado = generarItinerario({
      prefs: prefs(),
      candidatos: [],
      config: CONFIG,
    });

    expect(resultado.dias).toEqual([]);
    expect(resultado.costoTotalMxn).toBe(0);
    expect(resultado.advertencias.map((item) => item.codigo)).toEqual([
      'SIN_CANDIDATOS',
    ]);
  });

  it('es determinista con la misma entrada', () => {
    const entrada = {
      prefs: prefs(),
      candidatos: TABLA_27,
      config: CONFIG,
    };
    expect(generarItinerario(entrada)).toEqual(generarItinerario(entrada));
  });

  it('genera con 100 candidatos en menos de 100 ms', () => {
    const candidatos = Array.from({ length: 100 }, (_, indice) =>
      poi({
        id: `candidato-${String(indice).padStart(3, '0')}`,
        lat: 21.88 + (indice % 10) * 0.002,
        lng: -102.3 + Math.floor(indice / 10) * 0.002,
        costo: indice % 5 === 0 ? 50 : 0,
        duracionVisitaMin: 30,
        puntuacionVisible: 3 + (indice % 20) / 10,
      }),
    );
    // Duración amplia: mide selección, score y ordenamiento de los 100 POIs,
    // no los recortes iterativos de presupuesto/duración (cubiertos aparte).
    const entrada = {
      prefs: prefs({ duracionMin: 10_000, presupuestoMxn: 100_000 }),
      candidatos,
      config: CONFIG,
    };

    // Calentamiento para no medir la compilación de ts-jest.
    generarItinerario({ ...entrada, candidatos: candidatos.slice(0, 10) });

    const inicio = performance.now();
    const resultado = generarItinerario(entrada);
    const duracion = performance.now() - inicio;

    expect(resultado.dias.flatMap((dia) => dia.paradas).length).toBeGreaterThan(0);
    expect(duracion).toBeLessThan(100);
  });
});
