import { fireEvent, render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { crearPoiVista } from '../../../../test/helpers/fakes-catalogo';
import { FILTROS_INICIALES, TESTID } from '../../catalogo/types';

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

import PantallaInicio from '../../../../app/(tabs)/inicio';

const FONDA = crearPoiVista({
  id: 'fonda',
  nombre: 'Fonda La Esquina',
  categoria: { id: 1, slug: 'comida', nombre: 'Restaurante' },
});

const POSADA = crearPoiVista({
  id: 'posada',
  nombre: 'Posada del Valle',
  categoria: { id: 2, slug: 'hospedaje', nombre: 'Hospedaje' },
});

describe('pantalla Inicio (UI-01)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockEstado = estadoBase();
  });

  it('muestra el buscador, la sección de lugares y el estado vacío', async () => {
    await render(<PantallaInicio />);

    expect(screen.getByLabelText(cadenas.inicio.buscadorEtiqueta)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.vacioTitulo)).toBeOnTheScreen();
    expect(screen.queryByText(cadenas.inicio.seccionHospedaje)).toBeNull();
  });

  it('en modo offline avisa y usa la fecha del último sync', async () => {
    mockEstado = estadoBase({ conectado: false, ultimaSincronizacion: null });
    await render(<PantallaInicio />);

    expect(screen.getByText(cadenas.comun.sinConexion)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.sinSincronizar)).toBeOnTheScreen();
  });

  it('muestra los lugares en carrusel y abre la ficha al pulsar', async () => {
    mockEstado = estadoBase({ pois: [FONDA], todos: [FONDA] });
    await render(<PantallaInicio />);

    expect(screen.getByText(cadenas.inicio.seccionLugares)).toBeOnTheScreen();
    expect(screen.getByText(FONDA.nombre)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TESTID.tarjeta));

    expect(mockPush).toHaveBeenCalledWith('/poi/fonda');
  });

  it('muestra «Dónde hospedarte» solo cuando hay hospedajes', async () => {
    mockEstado = estadoBase({ pois: [FONDA, POSADA], todos: [FONDA, POSADA] });
    await render(<PantallaInicio />);

    expect(screen.getByText(cadenas.inicio.seccionHospedaje)).toBeOnTheScreen();
    expect(screen.getAllByText(POSADA.nombre).length).toBeGreaterThan(0);
  });

  it('los chips de categoría alternan el filtro y «Todos» lo limpia', async () => {
    const alternarCategoria = jest.fn();
    const cambiarFiltros = jest.fn();
    mockEstado = estadoBase({
      categorias: [{ id: 1, slug: 'comida', nombre: 'Restaurante' }],
      alternarCategoria,
      cambiarFiltros,
    });
    await render(<PantallaInicio />);

    await fireEvent.press(screen.getByRole('button', { name: 'Restaurante' }));
    expect(alternarCategoria).toHaveBeenCalledWith('comida');

    await fireEvent.press(screen.getByRole('button', { name: cadenas.catalogo.filtros.todos }));
    expect(cambiarFiltros).toHaveBeenCalledWith({ categorias: [] });
  });

  it('«Ver todos» lleva al directorio', async () => {
    mockEstado = estadoBase({ pois: [FONDA], todos: [FONDA] });
    await render(<PantallaInicio />);

    await fireEvent.press(screen.getByRole('button', { name: cadenas.inicio.verTodos }));
    expect(mockPush).toHaveBeenCalledWith('/directorio');
  });

  it('no duplica accesos a itinerarios ni al mapa (UI-01-25)', async () => {
    mockEstado = estadoBase({ pois: [FONDA], todos: [FONDA] });
    await render(<PantallaInicio />);

    expect(
      screen.queryByRole('button', { name: cadenas.itinerarios.misItinerarios }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: cadenas.itinerarios.crear })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver en el mapa' })).toBeNull();
    expect(mockPush).not.toHaveBeenCalledWith('/itinerario');
    expect(mockPush).not.toHaveBeenCalledWith('/itinerario/nuevo');
    expect(mockPush).not.toHaveBeenCalledWith('/mapa');
  });

  it('distingue el vacío por filtros y ofrece limpiarlos', async () => {
    const limpiarFiltros = jest.fn();
    mockEstado = estadoBase({ hayFiltrosActivos: true, limpiarFiltros });
    await render(<PantallaInicio />);

    expect(screen.getByText(cadenas.inicio.sinResultadosTitulo)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TESTID.inicioLimpiarFiltros));
    expect(limpiarFiltros).toHaveBeenCalledTimes(1);
  });
});
