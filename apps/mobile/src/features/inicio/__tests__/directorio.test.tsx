import { fireEvent, render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { crearPoiVista } from '../../../../test/helpers/fakes-catalogo';
import {
  FILTROS_INICIALES,
  PAGINACION_DIRECTORIO,
  RENDIMIENTO_LISTA,
  TESTID,
} from '../../catalogo/types';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

function estadoBase(parcial: Record<string, unknown> = {}) {
  return {
    pois: [],
    todos: [],
    cargando: false,
    sincronizando: false,
    error: null,
    ultimaSincronizacion: null,
    recargar: jest.fn(),
    filtros: FILTROS_INICIALES,
    cambiarFiltros: jest.fn(),
    alternarCategoria: jest.fn(),
    limpiarFiltros: jest.fn(),
    categorias: [],
    municipios: [],
    conectado: true,
    hayFiltrosActivos: false,
    ...parcial,
  };
}

let mockEstado = estadoBase();

jest.mock('@/features/inicio/hooks/useInicio', () => ({
  useInicio: () => mockEstado,
}));

import PantallaDirectorio from '../../../../app/(tabs)/directorio';

const FONDA = crearPoiVista({
  id: 'fonda',
  nombre: 'Fonda La Esquina',
  categoria: { id: 1, slug: 'comida', nombre: 'Restaurante' },
});

describe('pestaña Directorio (UI-01)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockEstado = estadoBase();
  });

  it('muestra el título, el subtítulo y el estado vacío del directorio', async () => {
    await render(<PantallaDirectorio />);

    expect(screen.getByRole('header', { name: cadenas.pestanas.directorio })).toBeOnTheScreen();
    expect(screen.getByText(cadenas.directorio.subtitulo)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.buscadorEtiqueta)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.vacioTitulo)).toBeOnTheScreen();
  });

  it('en modo offline avisa y usa la fecha del último sync', async () => {
    mockEstado = estadoBase({ conectado: false, ultimaSincronizacion: null });
    await render(<PantallaDirectorio />);

    expect(screen.getByText(cadenas.comun.sinConexion)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.sinSincronizar)).toBeOnTheScreen();
  });

  it('lista los POIs locales con su conteo y abre la ficha al pulsar', async () => {
    mockEstado = estadoBase({ pois: [FONDA], todos: [FONDA] });
    await render(<PantallaDirectorio />);

    expect(screen.getByText(`1 ${cadenas.directorio.opciones}`)).toBeOnTheScreen();
    expect(screen.getByText(FONDA.nombre)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TESTID.tarjeta));

    expect(mockPush).toHaveBeenCalledWith('/poi/fonda');
  });

  it('no muestra un acceso al mapa (la navegación queda en las pestañas)', async () => {
    await render(<PantallaDirectorio />);

    expect(screen.queryByRole('button', { name: 'Ver en el mapa' })).toBeNull();
    expect(mockPush).not.toHaveBeenCalledWith('/mapa');
  });

  it('carga el directorio en páginas y conserva el conteo completo', async () => {
    const muchos = Array.from({ length: 300 }, (_, indice) =>
      crearPoiVista({
        id: `poi-${indice}`,
        nombre: `Lugar ${indice}`,
        categoria: { id: 1, slug: 'comida', nombre: 'Comida' },
      }),
    );
    mockEstado = estadoBase({ pois: muchos, todos: muchos });
    await render(<PantallaDirectorio />);

    const lista = screen.getByTestId(TESTID.inicioFlatList);
    expect(lista.props.initialNumToRender).toBe(RENDIMIENTO_LISTA.iniciales);
    expect(lista.props.maxToRenderPerBatch).toBe(RENDIMIENTO_LISTA.lote);
    expect(lista.props.windowSize).toBe(RENDIMIENTO_LISTA.ventana);
    expect(lista.props.data).toHaveLength(PAGINACION_DIRECTORIO.iniciales);
    expect(screen.getByText(`300 ${cadenas.directorio.opciones}`)).toBeOnTheScreen();
    expect(screen.getAllByTestId(TESTID.tarjeta).length).toBeGreaterThan(0);
    expect(screen.getAllByTestId(TESTID.tarjeta).length).toBeLessThanOrEqual(300);

    await fireEvent(lista, 'onEndReached', { distanceFromEnd: 0 });

    expect(screen.getByTestId(TESTID.inicioFlatList).props.data).toHaveLength(
      PAGINACION_DIRECTORIO.iniciales + PAGINACION_DIRECTORIO.lote,
    );
    expect(screen.getByText(`300 ${cadenas.directorio.opciones}`)).toBeOnTheScreen();
  });

  it('reinicia la página visible cuando cambian los filtros', async () => {
    const muchos = Array.from({ length: 60 }, (_, indice) =>
      crearPoiVista({
        id: `poi-${indice}`,
        nombre: `Lugar ${indice}`,
        categoria: { id: 1, slug: 'comida', nombre: 'Comida' },
      }),
    );
    mockEstado = estadoBase({ pois: muchos, todos: muchos });
    const vista = await render(<PantallaDirectorio />);
    const lista = screen.getByTestId(TESTID.inicioFlatList);

    await fireEvent(lista, 'onEndReached', { distanceFromEnd: 0 });
    expect(screen.getByTestId(TESTID.inicioFlatList).props.data).toHaveLength(40);

    mockEstado = estadoBase({
      pois: muchos.slice(0, 25),
      todos: muchos,
      filtros: { ...FILTROS_INICIALES, q: 'Lugar' },
      hayFiltrosActivos: true,
    });
    await vista.rerender(<PantallaDirectorio />);

    expect(screen.getByText(`25 ${cadenas.directorio.opciones}`)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.inicioFlatList).props.data).toHaveLength(
      PAGINACION_DIRECTORIO.iniciales,
    );
  });

  it('distingue el vacío por filtros y ofrece limpiarlos', async () => {
    const limpiarFiltros = jest.fn();
    mockEstado = estadoBase({ hayFiltrosActivos: true, limpiarFiltros });
    await render(<PantallaDirectorio />);

    expect(screen.getByText(cadenas.inicio.sinResultadosTitulo)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TESTID.inicioLimpiarFiltros));
    expect(limpiarFiltros).toHaveBeenCalledTimes(1);
  });
});
