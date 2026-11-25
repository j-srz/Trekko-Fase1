import { crearPoiVista } from '../../../../test/helpers/fakes-catalogo';
import { contarFiltros, filtrarPois, hayFiltros, normalizarTexto } from '../filtros';
import { FILTROS_INICIALES, type FiltrosPoi } from '../types';

const CAFE = crearPoiVista({
  id: 'cafe',
  nombre: 'Café Central',
  categoria: { id: 1, slug: 'comida', nombre: 'Comida' },
  municipioId: 1,
  costoPromedio: 120,
  destacado: false,
  descripcion: 'Café de especialidad',
  duracionVisitaMin: 45,
});

const MUSEO = crearPoiVista({
  id: 'museo',
  nombre: 'Museo de Arte',
  categoria: { id: 2, slug: 'cultura', nombre: 'Cultura' },
  municipioId: 2,
  costoPromedio: 60,
  destacado: true,
  duracionVisitaMin: 120,
});

const PARQUE = crearPoiVista({
  id: 'parque',
  nombre: 'Parque Ecológico',
  categoria: { id: 3, slug: 'naturaleza', nombre: 'Naturaleza' },
  municipioId: 1,
  costoPromedio: 0,
  duracionVisitaMin: null,
});

const POIS = [CAFE, MUSEO, PARQUE];

function filtros(parcial: Partial<FiltrosPoi>): FiltrosPoi {
  return { ...FILTROS_INICIALES, ...parcial };
}

describe('filtros locales del directorio (FRONT-04 tarea 2)', () => {
  it('normaliza mayúsculas y acentos', () => {
    expect(normalizarTexto('  Café  ')).toBe('cafe');
  });

  it('busca por nombre y descripción sin distinguir acentos', () => {
    expect(filtrarPois(POIS, filtros({ q: 'cafe' })).map((p) => p.id)).toEqual(['cafe']);
    expect(filtrarPois(POIS, filtros({ q: 'ESPECIALIDAD' })).map((p) => p.id)).toEqual([
      'cafe',
    ]);
  });

  it('combina categoría multi, costo, municipio y tiempo disponible', () => {
    const resultado = filtrarPois(
      POIS,
      filtros({
        categorias: ['comida', 'cultura'],
        costoMax: 100,
        municipioId: 2,
        tiempoMaxMin: 120,
      }),
    );

    expect(resultado.map((p) => p.id)).toEqual(['museo']);
  });

  it('excluye los POIs sin duración conocida cuando se filtra por tiempo', () => {
    expect(filtrarPois(POIS, filtros({ tiempoMaxMin: 120 })).map((p) => p.id)).toEqual([
      'museo',
      'cafe',
    ]);
  });

  it('ordena destacados primero y luego por nombre', () => {
    expect(filtrarPois(POIS, FILTROS_INICIALES).map((p) => p.id)).toEqual([
      'museo',
      'cafe',
      'parque',
    ]);
  });

  it('procesa 300 POIs locales sin perder resultados (criterio de lista fluida)', () => {
    const muchos = Array.from({ length: 300 }, (_, indice) =>
      crearPoiVista({
        id: `poi-${indice}`,
        nombre: `Lugar ${indice}`,
        categoria: { id: (indice % 6) + 1, slug: `cat-${indice % 6}`, nombre: 'Categoría' },
        costoPromedio: (indice % 10) * 50,
      }),
    );

    expect(filtrarPois(muchos, FILTROS_INICIALES)).toHaveLength(300);

    const combinados = filtrarPois(
      muchos,
      filtros({ categorias: ['cat-2'], costoMax: 300 }),
    );
    expect(combinados.length).toBeGreaterThan(0);
    expect(
      combinados.every(
        (poi) => poi.categoria.slug === 'cat-2' && poi.costoPromedio <= 300,
      ),
    ).toBe(true);
  });

  it('detecta y cuenta las facetas activas', () => {
    expect(hayFiltros(FILTROS_INICIALES)).toBe(false);
    expect(contarFiltros(FILTROS_INICIALES)).toBe(0);

    const activos = filtros({
      q: 'cafe',
      categorias: ['comida', 'cultura'],
      costoMax: 100,
      municipioId: 1,
      tiempoMaxMin: 60,
    });
    expect(hayFiltros(activos)).toBe(true);
    expect(contarFiltros(activos)).toBe(5);
  });
});
