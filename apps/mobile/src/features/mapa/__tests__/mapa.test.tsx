import { fireEvent, render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import type { MunicipioPublico } from '@trekko/contracts';

import { crearPoiVista } from '../../../../test/helpers/fakes-catalogo';
import {
  FILTROS_MAPA_INICIALES,
  TESTID,
  testIdPin,
  type FiltrosMapa,
  type PoiMapa,
} from '../types';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const POSICION = { lat: 21.88, lng: -102.296 };

let mockUbicacion = {
  estado: 'inicial',
  posicion: null as { lat: number; lng: number } | null,
  puedeReintentar: true,
  solicitar: jest.fn(),
};

jest.mock('@/features/mapa/hooks/useUbicacion', () => ({
  useUbicacion: () => mockUbicacion,
}));

const CAFE: PoiMapa = {
  ...crearPoiVista({
    id: 'cafe',
    nombre: 'Café Central',
    categoria: { id: 1, slug: 'restaurante', nombre: 'Restaurantes' },
    costoPromedio: 120,
    enlaces: { whatsapp: 'https://wa.me/521234567890' },
  }),
  distanciaM: 850,
};

function estadoBase() {
  return {
    pois: [CAFE] as PoiMapa[],
    todos: [CAFE],
    categorias: [],
    municipios: [],
    municipioActivo: null as MunicipioPublico | null,
    filtros: FILTROS_MAPA_INICIALES as FiltrosMapa,
    origen: {
      tipo: 'municipio' as const,
      municipioId: 1,
      lat: 21.8798228,
      lng: -102.2960467,
      nombre: 'Aguascalientes',
    },
    cargando: false,
    actualizando: false,
    error: null as string | null,
    conectado: true as boolean | null,
    cambiarFiltros: jest.fn(),
    alternarCategoria: jest.fn(),
    seleccionarMunicipio: jest.fn(),
    limpiarFiltros: jest.fn(),
    actualizar: jest.fn(async () => undefined),
  };
}

let mockMapa = estadoBase();

jest.mock('@/features/mapa/hooks/usePoisCercanos', () => ({
  usePoisCercanos: () => mockMapa,
}));

import PantallaMapa from '../../../../app/(tabs)/mapa';

describe('pantalla Mapa (FRONT-05)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockMapa = estadoBase();
    mockUbicacion = {
      estado: 'inicial',
      posicion: null,
      puedeReintentar: true,
      solicitar: jest.fn(),
    };
  });

  it('muestra el mapa, los pines y la tarjeta explicativa del permiso', async () => {
    await render(<PantallaMapa />);

    expect(screen.getByRole('header', { name: cadenas.pestanas.mapa })).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.mapa)).toBeOnTheScreen();
    expect(screen.getByTestId(testIdPin('cafe'))).toBeOnTheScreen();
    expect(screen.getByText(cadenas.mapa.ubicacion.titulo)).toBeOnTheScreen();
    expect(screen.getByText(`${cadenas.mapa.centradoEn} Aguascalientes`)).toBeOnTheScreen();
  });

  it('el botón de ubicación pide permiso y vuelve al modo «mi ubicación»', async () => {
    await render(<PantallaMapa />);

    await fireEvent.press(screen.getByTestId(TESTID.ubicacionBoton));

    expect(mockMapa.cambiarFiltros).toHaveBeenCalledWith({ municipioId: null });
    expect(mockUbicacion.solicitar).toHaveBeenCalledTimes(1);
  });

  it('sin red avisa de que el mapa es limitado pero conserva los pines', async () => {
    mockMapa = { ...estadoBase(), conectado: false };
    await render(<PantallaMapa />);

    expect(screen.getByText(cadenas.mapa.bannerOfflineTitulo)).toBeOnTheScreen();
    expect(screen.getByTestId(testIdPin('cafe'))).toBeOnTheScreen();
  });

  it('si el permiso se niega, sigue centrado en el municipio', async () => {
    mockUbicacion = {
      estado: 'denegado',
      posicion: null,
      puedeReintentar: false,
      solicitar: jest.fn(),
    };
    mockMapa = {
      ...estadoBase(),
      municipioActivo: {
        id: 1,
        clave: 'aguascalientes',
        nombre: 'Aguascalientes',
        esPuebloMagico: false,
        centroide: { lat: 21.8798228, lng: -102.2960467 },
      },
    };

    await render(<PantallaMapa />);

    expect(screen.getByText(cadenas.mapa.ubicacion.denegadaTitulo)).toBeOnTheScreen();
    expect(screen.getByText(`${cadenas.mapa.centradoEn} Aguascalientes`)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.mapa)).toBeOnTheScreen();
  });

  it('al tocar un pin abre la hoja y «Ver ficha» navega al detalle', async () => {
    await render(<PantallaMapa />);

    await fireEvent.press(screen.getByTestId(testIdPin('cafe')));

    expect(screen.getByTestId(TESTID.hoja)).toBeOnTheScreen();
    expect(screen.getByText('A 850 m')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(TESTID.hojaVerFicha));
    expect(mockPush).toHaveBeenCalledWith('/poi/cafe');
  });

  it('sin lugares en el radio lo explica', async () => {
    mockMapa = { ...estadoBase(), pois: [] };
    await render(<PantallaMapa />);

    expect(screen.getByTestId(TESTID.sinLugares)).toBeOnTheScreen();
  });

  it('con ubicación concedida ofrece centrar en ella si se eligió municipio', async () => {
    mockUbicacion = {
      estado: 'concedido',
      posicion: POSICION,
      puedeReintentar: true,
      solicitar: jest.fn(),
    };
    mockMapa = {
      ...estadoBase(),
      filtros: { ...FILTROS_MAPA_INICIALES, municipioId: 2 },
    };

    await render(<PantallaMapa />);

    await fireEvent.press(screen.getByTestId(TESTID.centrarBoton));
    expect(mockMapa.cambiarFiltros).toHaveBeenCalledWith({ municipioId: null });
    expect(mockUbicacion.solicitar).not.toHaveBeenCalled();
  });

  it('un error de actualización ofrece reintentar', async () => {
    mockMapa = { ...estadoBase(), error: 'Fallo de red' };
    await render(<PantallaMapa />);

    expect(screen.getByText(cadenas.mapa.errorTitulo)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(cadenas.comun.reintentar));
    expect(mockMapa.actualizar).toHaveBeenCalledTimes(1);
  });
});
