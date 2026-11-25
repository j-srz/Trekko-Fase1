import { act, renderHook } from '@testing-library/react-native';

import type { Horario } from '@trekko/contracts';

import { ErrorApi } from '@/core/api/error-api';

import {
  FakeServicioCatalogo,
  crearCategoria,
  crearMunicipio,
  crearPoiVista,
} from '../../../../../test/helpers/fakes-catalogo';
import type { ConsultaCercanos } from '../../services/cercania.service';
import type { FiltrosMapa, PoiMapa } from '../../types';
import { usePoisCercanos, type PuertoCercania } from '../usePoisCercanos';

const AGUASCALIENTES = crearMunicipio({
  id: 1,
  clave: 'aguascalientes',
  nombre: 'Aguascalientes',
  centroide: { lat: 21.8798228, lng: -102.2960467 },
});

const CALVILLO = crearMunicipio({
  id: 2,
  clave: 'calvillo',
  nombre: 'Calvillo',
  centroide: { lat: 21.8469072, lng: -102.7187506 },
});

const HORARIO_CERRADO: Horario = {
  lun: [],
  mar: [],
  mie: [],
  jue: [],
  vie: [],
  sab: [],
  dom: [],
};

const CAFE = crearPoiVista({
  id: 'cafe',
  nombre: 'Café Central',
  categoria: { id: 1, slug: 'restaurante', nombre: 'Restaurantes' },
  municipioId: 1,
  ubicacion: { lat: 21.8805, lng: -102.296 },
  horario: null,
});

const MUSEO = crearPoiVista({
  id: 'museo',
  nombre: 'Museo de Arte',
  categoria: { id: 2, slug: 'atractivo', nombre: 'Atractivos y cultura' },
  municipioId: 1,
  ubicacion: { lat: 21.9, lng: -102.29 },
  horario: HORARIO_CERRADO,
});

const RUTA_CALVILLO = crearPoiVista({
  id: 'calvillo',
  nombre: 'Mirador de Calvillo',
  categoria: { id: 3, slug: 'aventura', nombre: 'Aventura' },
  municipioId: 2,
  ubicacion: { lat: 21.8475, lng: -102.718 },
  horario: HORARIO_CERRADO,
});

const AHORA = new Date('2026-11-24T12:00:00.000Z');

class FakeCercania implements PuertoCercania {
  llamadas: ConsultaCercanos[] = [];
  error: unknown = null;
  buscarCercanos = jest.fn(async (consulta: ConsultaCercanos) => {
    if (this.error !== null) {
      throw this.error;
    }
    this.llamadas.push(consulta);
    return { total: 0, descargados: 0 };
  });
}

function servicioConPois(): FakeServicioCatalogo {
  const servicio = new FakeServicioCatalogo([CAFE, MUSEO, RUTA_CALVILLO]);
  servicio.categorias = [
    crearCategoria({ id: 1, slug: 'restaurante', nombre: 'Restaurantes' }),
    crearCategoria({ id: 2, slug: 'atractivo', nombre: 'Atractivos y cultura' }),
    crearCategoria({ id: 3, slug: 'aventura', nombre: 'Aventura' }),
  ];
  servicio.municipios = [AGUASCALIENTES, CALVILLO];
  return servicio;
}

async function esperarTicks(): Promise<void> {
  await act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 20));
  });
}

async function montar(
  servicio: FakeServicioCatalogo,
  cercania: FakeCercania,
  opciones: {
    conectado?: boolean | null;
    ubicacion?: { lat: number; lng: number } | null;
    filtrosIniciales?: Partial<FiltrosMapa>;
  } = {},
) {
  const { result } = await renderHook(() =>
    usePoisCercanos({
      servicioCatalogo: servicio,
      servicioCercania: cercania,
      conectado: opciones.conectado ?? false,
      ubicacion: opciones.ubicacion ?? null,
      ahora: AHORA,
      filtrosIniciales: opciones.filtrosIniciales,
    }),
  );
  await esperarTicks();
  return result;
}

function ids(pois: PoiMapa[]): string[] {
  return pois.map((poi) => poi.id);
}

describe('usePoisCercanos (FRONT-05 tarea 4)', () => {
  it('sin red pinta los POIs locales dentro del radio y no llama a E-08', async () => {
    const servicio = servicioConPois();
    const cercania = new FakeCercania();

    const result = await montar(servicio, cercania, {
      conectado: false,
      ubicacion: { lat: 21.8798228, lng: -102.2960467 },
    });

    expect(result.current.cargando).toBe(false);
    expect(ids(result.current.pois)).toEqual(['cafe', 'museo']);
    expect(result.current.pois[0]?.distanciaM).toBeGreaterThan(0);
    expect(cercania.buscarCercanos).not.toHaveBeenCalled();
  });

  it('sin ubicación se centra en Aguascalientes y no muestra distancia', async () => {
    const servicio = servicioConPois();
    const result = await montar(servicio, new FakeCercania(), { conectado: false });

    expect(result.current.municipioActivo?.clave).toBe('aguascalientes');
    expect(result.current.origen).toEqual(
      expect.objectContaining({ tipo: 'municipio', municipioId: 1 }),
    );
    expect(ids(result.current.pois)).toEqual(['cafe', 'museo']);
    expect(result.current.pois.every((poi) => poi.distanciaM === null)).toBe(true);
  });

  it('con ubicación elige el municipio más cercano', async () => {
    const servicio = servicioConPois();
    const result = await montar(servicio, new FakeCercania(), {
      conectado: false,
      ubicacion: { lat: 21.847, lng: -102.719 },
    });

    expect(result.current.municipioActivo?.clave).toBe('calvillo');
    expect(result.current.origen).toEqual(expect.objectContaining({ tipo: 'usuario' }));
    expect(ids(result.current.pois)).toEqual(['calvillo']);
  });

  it('aplica categorías y «Abierto ahora» sobre la caché', async () => {
    const servicio = servicioConPois();
    const cercania = new FakeCercania();
    const result = await montar(servicio, cercania, {
      conectado: false,
      ubicacion: { lat: 21.8798228, lng: -102.2960467 },
      filtrosIniciales: { categorias: ['atractivo'], radioM: 50_000 },
    });

    expect(ids(result.current.pois)).toEqual(['museo']);

    await act(async () => {
      result.current.cambiarFiltros({ categorias: [], soloAbiertos: true });
    });

    // El museo está cerrado; el café conserva su horario desconocido.
    expect(ids(result.current.pois)).toEqual(['cafe']);
  });

  it('consulta E-08 con posición, radio y filtros cuando hay red', async () => {
    const servicio = servicioConPois();
    const cercania = new FakeCercania();
    const result = await montar(servicio, cercania, {
      conectado: true,
      ubicacion: { lat: 21.8798228, lng: -102.2960467 },
    });

    expect(cercania.buscarCercanos).toHaveBeenCalledTimes(1);
    expect(cercania.llamadas[0]).toEqual(
      expect.objectContaining({
        origen: { lat: 21.8798228, lng: -102.2960467 },
        radioM: 5000,
        categorias: [],
        municipioId: null,
        soloAbiertos: false,
      }),
    );

    await act(async () => {
      result.current.alternarCategoria('atractivo');
    });
    await esperarTicks();

    expect(cercania.buscarCercanos).toHaveBeenCalledTimes(2);
    expect(cercania.llamadas[1]?.categorias).toEqual(['atractivo']);
  });

  it('al elegir municipio recentra en su centroide y filtra por municipio', async () => {
    const servicio = servicioConPois();
    const cercania = new FakeCercania();
    const result = await montar(servicio, cercania, {
      conectado: false,
      ubicacion: { lat: 21.8798228, lng: -102.2960467 },
    });

    await act(async () => {
      result.current.seleccionarMunicipio(2);
    });

    expect(result.current.origen).toEqual(
      expect.objectContaining({
        tipo: 'municipio',
        municipioId: 2,
        lat: CALVILLO.centroide.lat,
        lng: CALVILLO.centroide.lng,
      }),
    );
    expect(ids(result.current.pois)).toEqual(['calvillo']);
  });

  it('limpia los filtros conservando el catálogo', async () => {
    const servicio = servicioConPois();
    const result = await montar(servicio, new FakeCercania(), {
      conectado: false,
      filtrosIniciales: {
        categorias: ['aventura'],
        soloAbiertos: true,
        municipioId: 2,
        radioM: 1000,
      },
    });

    await act(async () => {
      result.current.limpiarFiltros();
    });

    expect(result.current.filtros).toEqual({
      categorias: [],
      soloAbiertos: false,
      municipioId: null,
      radioM: 5000,
    });
  });

  it('un fallo de red no duplica el banner; otro error sí se muestra', async () => {
    const servicio = servicioConPois();
    const cercania = new FakeCercania();
    cercania.error = new ErrorApi(0, 'ERROR_DE_RED', 'Sin red.', null);

    const result = await montar(servicio, cercania, {
      conectado: true,
      ubicacion: { lat: 21.8798228, lng: -102.2960467 },
    });

    expect(result.current.error).toBeNull();
    expect(ids(result.current.pois)).toEqual(['cafe', 'museo']);

    cercania.error = new ErrorApi(500, 'ERROR_INTERNO', 'Fallo.', null);
    await act(async () => {
      await result.current.actualizar();
    });

    expect(result.current.error).toBe(
      'Revisa tu conexión e inténtalo de nuevo. Los pines guardados siguen visibles.',
    );
  });
});
