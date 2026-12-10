import type { CategoriaPublica, ParametrosItinerario } from '@trekko/contracts';
import type { PoiCandidato } from '@trekko/itinerario-core';

import fixtureJson from '../../../../../../../packages/itinerario-core/__fixtures__/itinerario-servidor.json';
import {
  construirCandidatos,
  ErrorRutaIncompleta,
  generarDesdeRuta,
  generarLocal,
  type PoiLocalCandidato,
} from '../generador-local.service';
import type { RutaVista } from '../../types';

interface Fixture {
  prefs: {
    municipioId: number;
    fecha: string;
    duracionMin: number;
    presupuestoMxn: number;
    intereses: string[];
    horaInicio: string;
    incluirHospedaje: boolean;
    permitirDividirDias: boolean;
  };
  config: {
    tarifaKm: number;
    velocidadKmh: number;
    factorRuta: number;
    pesos: { interes: number; calificacion: number; costo: number };
    mediaGlobalC: number;
  };
  candidatos: PoiCandidato[];
  respuesta: Record<string, unknown> & {
    costoTotalMxn: number;
    duracionTotalMin: number;
    origen: string;
  };
}

const fixture = fixtureJson as unknown as Fixture;

function parametros(parcial: Partial<ParametrosItinerario> = {}): ParametrosItinerario {
  return {
    municipioId: fixture.prefs.municipioId,
    fecha: fixture.prefs.fecha,
    duracionHoras: fixture.prefs.duracionMin / 60,
    presupuestoMxn: fixture.prefs.presupuestoMxn,
    intereses: [...fixture.prefs.intereses],
    incluirHospedaje: fixture.prefs.incluirHospedaje,
    permitirDividirDias: fixture.prefs.permitirDividirDias,
    horaInicio: fixture.prefs.horaInicio,
    ...parcial,
  };
}

function aPoiLocal(candidato: PoiCandidato): PoiLocalCandidato {
  return {
    id: candidato.id,
    nombre: candidato.nombre,
    categoriaSlug: candidato.categoriaSlug,
    municipioId: fixture.prefs.municipioId,
    ubicacionLat: candidato.lat,
    ubicacionLng: candidato.lng,
    costoPromedio: candidato.costo,
    puntuacionVisible: candidato.puntuacionVisible,
    horarioJson: candidato.horario,
    duracionVisitaMin: candidato.duracionVisitaMin,
  };
}

function categoriasDe(candidatos: PoiCandidato[]): CategoriaPublica[] {
  const mapa = new Map<string, CategoriaPublica>();
  for (const candidato of candidatos) {
    if (!mapa.has(candidato.categoriaSlug)) {
      mapa.set(candidato.categoriaSlug, {
        id: mapa.size + 1,
        slug: candidato.categoriaSlug,
        nombre: candidato.categoriaSlug,
        tipoGasto: candidato.tipoGasto,
        icono: null,
      });
    }
  }
  return [...mapa.values()];
}

const POIS = fixture.candidatos.map(aPoiLocal);
const CATEGORIAS = categoriasDe(fixture.candidatos);

describe('generador-local (FRONT-06)', () => {
  it('reproduce la Tabla 27 con el núcleo y factor 1: $650 y 5 h 30', () => {
    const salida = generarLocal({
      parametros: parametros(),
      pois: POIS,
      categorias: CATEGORIAS,
      datosActualizadosA: null,
      config: { ...fixture.config, factorRuta: 1 },
    });

    expect(salida.propuesta.costoTotalMxn).toBe(650);
    expect(salida.propuesta.duracionTotalMin).toBe(330);
    expect(salida.propuesta.origen).toBe('local');
    expect(salida.propuesta.dias[0]?.paradas.map((parada) => parada.poiId)).toEqual([
      'a-plaza',
      'b-mirador',
      'c-comida',
      'd-artesanias',
    ]);
  });

  it('coincide con la respuesta registrada del servidor (paridad)', () => {
    const salida = generarLocal({
      parametros: parametros(),
      pois: POIS,
      categorias: CATEGORIAS,
      datosActualizadosA: null,
      config: fixture.config,
    });

    const { origen: _origenLocal, ...local } = salida.propuesta;
    const { origen: _origenServidor, ...servidor } = fixture.respuesta;
    expect(local).toEqual(servidor);
  });

  it('marca origen local y la fecha de los datos usados', () => {
    const salida = generarLocal({
      parametros: parametros(),
      pois: POIS,
      categorias: CATEGORIAS,
      datosActualizadosA: '2026-11-24T10:00:00.000Z',
      config: fixture.config,
    });

    expect(salida.propuesta.origen).toBe('local');
    expect(salida.propuesta.datosActualizadosA).toBe(
      '2026-11-24T10:00:00.000Z',
    );
  });

  it('respeta el presupuesto cuando los POIs locales son demasiado caros', () => {
    const caro: PoiLocalCandidato = {
      ...(POIS[0] as PoiLocalCandidato),
      id: 'caro',
      nombre: 'Caro',
      costoPromedio: 500,
    };
    const salida = generarLocal({
      parametros: parametros({ presupuestoMxn: 10 }),
      pois: [caro],
      categorias: CATEGORIAS,
      datosActualizadosA: null,
      config: { ...fixture.config, factorRuta: 1 },
    });

    expect(salida.propuesta.dentroDePresupuesto).toBe(true);
    expect(salida.propuesta.costoTotalMxn).toBeLessThanOrEqual(10);
    expect(salida.propuesta.dias.flatMap((dia) => dia.paradas)).toHaveLength(0);
    expect(
      salida.propuesta.advertencias.map((item) => item.codigo),
    ).toContain('PRESUPUESTO_LIMITADO');
  });

  it('descarta POIs sin horario o duración y no inventa valores', () => {
    const incompletos: PoiLocalCandidato[] = [
      {
        id: 'sin-horario',
        nombre: 'Sin horario',
        categoriaSlug: 'atractivo',
        municipioId: 1,
        ubicacionLat: 21.88,
        ubicacionLng: -102.3,
        costoPromedio: 50,
        puntuacionVisible: 4,
        horarioJson: null,
        duracionVisitaMin: 60,
      },
      {
        id: 'sin-duracion',
        nombre: 'Sin duración',
        categoriaSlug: 'atractivo',
        municipioId: 1,
        ubicacionLat: 21.89,
        ubicacionLng: -102.31,
        costoPromedio: 50,
        puntuacionVisible: 4,
        horarioJson: fixture.candidatos[0]?.horario ?? null,
        duracionVisitaMin: null,
      },
    ];

    const { candidatos, omitidos } = construirCandidatos(incompletos, CATEGORIAS);
    expect(candidatos).toHaveLength(0);
    expect(omitidos).toBe(2);

    const salida = generarLocal({
      parametros: parametros(),
      pois: incompletos,
      categorias: CATEGORIAS,
      datosActualizadosA: null,
    });
    expect(salida.propuesta.dias).toEqual([]);
    expect(
      salida.propuesta.advertencias.map((item) => item.codigo),
    ).toContain('SIN_CANDIDATOS');
  });

  it('con 100 lugares por municipio solo usa el municipio elegido y no duplica paradas', () => {
    const crearPoi = (municipioId: number, indice: number): PoiLocalCandidato => ({
      id: `m${municipioId}-${indice}`,
      nombre: `Lugar ${municipioId}-${indice}`,
      categoriaSlug: 'atractivo',
      municipioId,
      ubicacionLat: 21.88 + (indice % 10) * 0.001,
      ubicacionLng: -102.3 + Math.floor(indice / 10) * 0.001,
      costoPromedio: indice % 5 === 0 ? 100 : 0,
      puntuacionVisible: Number((4.9 - (indice % 10) * 0.1).toFixed(1)),
      horarioJson: fixture.candidatos[0]?.horario ?? null,
      duracionVisitaMin: 60,
    });

    const todos = [
      ...Array.from({ length: 100 }, (_, indice) => crearPoi(1, indice)),
      ...Array.from({ length: 100 }, (_, indice) => crearPoi(2, indice)),
    ];

    const salida = generarLocal({
      parametros: parametros({
        municipioId: 1,
        duracionHoras: 10,
        presupuestoMxn: 5000,
      }),
      pois: todos,
      categorias: CATEGORIAS,
      datosActualizadosA: null,
      config: { ...fixture.config, factorRuta: 1 },
    });

    const ids = salida.propuesta.dias.flatMap((dia) =>
      dia.paradas.map((parada) => parada.poiId),
    );
    expect(salida.candidatos).toBe(100);
    expect(ids.length).toBeGreaterThanOrEqual(3);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id.startsWith('m1-')).toBe(true);
    }
  });

  it('usa la ruta como secuencia fija al generar desde E-19 offline', () => {
    const ruta: RutaVista = {
      id: 'ruta-1',
      tipo: 'original',
      estado: 'publicada',
      titulo: 'Ruta de prueba',
      descripcion: null,
      municipioId: 1,
      autor: { id: 'sistema', nombre: 'Trekko' },
      costoEstimado: 0,
      duracionMin: 0,
      usos: 0,
      paradas: [
        {
          poiId: 'a-plaza',
          orden: 1,
          duracionVisitaMin: 60,
          nombre: 'Plaza',
          categoriaSlug: 'atractivo',
          costoPromedio: 0,
        },
        {
          poiId: 'b-mirador',
          orden: 2,
          duracionVisitaMin: 90,
          nombre: 'Mirador',
          categoriaSlug: 'atractivo',
          costoPromedio: 50,
        },
      ],
    };

    const propuesta = generarDesdeRuta({
      ruta,
      pois: POIS,
      categorias: CATEGORIAS,
      fecha: '2026-12-01',
      horaInicio: '09:00',
      datosActualizadosA: null,
      config: { ...fixture.config, factorRuta: 1 },
    });

    expect(propuesta.dias[0]?.paradas.map((parada) => parada.poiId)).toEqual([
      'a-plaza',
      'b-mirador',
    ]);
    expect(propuesta.dias[0]?.paradas[1]?.traslado).not.toBeNull();
    expect(propuesta.dentroDePresupuesto).toBe(true);
    expect(propuesta.origen).toBe('local');
  });

  it('falla si la ruta referencia un POI que la caché no tiene', () => {
    const ruta: RutaVista = {
      id: 'ruta-2',
      tipo: 'original',
      estado: 'publicada',
      titulo: 'Ruta incompleta',
      descripcion: null,
      municipioId: 1,
      autor: { id: 'sistema', nombre: 'Trekko' },
      costoEstimado: 0,
      duracionMin: 0,
      usos: 0,
      paradas: [
        {
          poiId: 'no-existe',
          orden: 1,
          duracionVisitaMin: 60,
          nombre: 'Fantasma',
          categoriaSlug: 'atractivo',
          costoPromedio: 0,
        },
      ],
    };

    expect(() =>
      generarDesdeRuta({
        ruta,
        pois: POIS,
        categorias: CATEGORIAS,
        fecha: '2026-12-01',
        horaInicio: '09:00',
        datosActualizadosA: null,
      }),
    ).toThrow(ErrorRutaIncompleta);
  });
});
