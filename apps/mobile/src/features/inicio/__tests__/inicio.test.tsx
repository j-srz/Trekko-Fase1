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

describe('pantalla Inicio (FRONT-04)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockEstado = estadoBase();
  });

  it('muestra el buscador y el estado vacío del directorio', async () => {
    await render(<PantallaInicio />);

    expect(screen.getByRole('header', { name: cadenas.pestanas.inicio })).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.buscadorEtiqueta)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.vacioTitulo)).toBeOnTheScreen();
  });

  it('en modo offline avisa y usa la fecha del último sync', async () => {
    mockEstado = estadoBase({ conectado: false, ultimaSincronizacion: null });
    await render(<PantallaInicio />);

    expect(screen.getByText(cadenas.comun.sinConexion)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.inicio.sinSincronizar)).toBeOnTheScreen();
  });

  it('lista los POIs locales y abre la ficha al pulsar', async () => {
    mockEstado = estadoBase({ pois: [FONDA], todos: [FONDA] });
    await render(<PantallaInicio />);

    expect(screen.getByText(FONDA.nombre)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TESTID.tarjeta));

    expect(mockPush).toHaveBeenCalledWith('/poi/fonda');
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
