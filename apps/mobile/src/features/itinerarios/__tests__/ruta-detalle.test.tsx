import { fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/core/i18n/es';

import type { RutaVista } from '../types';
import { TESTID } from '../types';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockUsar = jest.fn();
const mockDerivar = jest.fn();

let mockParametros: { id: string; atribucion?: string } = { id: 'ruta-1' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParametros,
  useRouter: () => ({ back: mockBack, push: mockPush, replace: mockReplace }),
}));

jest.mock('@/core/conectividad/use-conectividad', () => ({
  useConectividad: () => ({ conectado: true }),
}));

jest.mock('@/features/mapa/components/MapaPois', () => ({
  mapaNativoDisponible: () => true,
}));

let mockEstadoRuta: {
  ruta: RutaVista | null;
  cargando: boolean;
  usando: boolean;
  derivando: boolean;
  error: string | null;
  guardado: null;
  usar: typeof mockUsar;
  derivar: typeof mockDerivar;
  recargar: jest.Mock;
};

jest.mock('@/features/itinerarios/hooks/useRutas', () => ({
  useRuta: () => mockEstadoRuta,
}));

import PantallaRuta from '../../../../app/ruta/[id]';

const RUTA: RutaVista = {
  id: 'ruta-1',
  tipo: 'original',
  estado: 'publicada',
  titulo: 'Ruta del paisaje',
  descripcion: 'Un recorrido entre lugares del municipio.',
  municipioId: 1,
  autor: { id: 'autor-1', nombre: 'Equipo Trekko' },
  costoEstimado: 450,
  duracionMin: 180,
  usos: 3,
  paradas: [
    {
      poiId: 'poi-1',
      orden: 1,
      duracionVisitaMin: 90,
      nombre: 'Presa',
      categoriaSlug: 'atractivo',
      costoPromedio: 100,
      lat: 21.88,
      lng: -102.3,
    },
    {
      poiId: 'poi-2',
      orden: 2,
      duracionVisitaMin: 45,
      nombre: 'Mirador',
      categoriaSlug: 'atractivo',
      costoPromedio: 50,
      lat: 21.9,
      lng: -102.3,
      polyline: '??AC@B',
    },
  ],
};

function estadoRuta(parcial: Partial<typeof mockEstadoRuta> = {}) {
  return {
    ruta: RUTA,
    cargando: false,
    usando: false,
    derivando: false,
    error: null,
    guardado: null,
    usar: mockUsar,
    derivar: mockDerivar,
    recargar: jest.fn(),
    ...parcial,
  };
}

describe('detalle de ruta', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockPush.mockReset();
    mockReplace.mockReset();
    mockUsar.mockReset().mockResolvedValue(null);
    mockDerivar.mockReset().mockResolvedValue(null);
    mockParametros = { id: 'ruta-1' };
    mockEstadoRuta = estadoRuta();
  });

  it('muestra la información disponible y el respaldo visual para la portada', async () => {
    await render(<PantallaRuta />);

    expect(screen.getByTestId(TESTID.rutaDetalle)).toBeOnTheScreen();
    expect(screen.getByText(RUTA.titulo)).toBeOnTheScreen();
    expect(screen.getByText('Un recorrido entre lugares del municipio.')).toBeOnTheScreen();
    expect(screen.getByText('Presa')).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.rutaFecha)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.rutaTrazado)).toBeOnTheScreen();
    expect(
      screen.getByTestId(`${TESTID.rutaTrazado}-segmento-0`).props
        .accessibilityLabel,
    ).toContain('"latitude":0.000001');
    expect(screen.getByTestId(TESTID.rutaGuardar)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.rutaIniciar)).toBeOnTheScreen();
    expect(screen.getAllByText('Trekko Originals').length).toBeGreaterThan(0);
  });

  it('conserva la navegación y usa la fecha elegida al copiar la ruta', async () => {
    await render(<PantallaRuta />);

    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
    expect(mockBack).toHaveBeenCalledTimes(1);

    await fireEvent.changeText(screen.getByTestId(TESTID.rutaFecha), '2099-12-25');
    await fireEvent.press(screen.getByTestId(TESTID.rutaUsar));
    expect(mockUsar).toHaveBeenCalledWith('2099-12-25');

    await fireEvent.press(
      screen.getByRole('button', {
        name: `${t('itinerarios.rutas.verFicha')}: Presa`,
      }),
    );
    expect(mockPush).toHaveBeenCalledWith('/poi/poi-1');
  });

  it('deriva la ruta con atribución y navega a la copia (OLA-2)', async () => {
    mockDerivar.mockResolvedValue({
      id: 'ruta-nueva',
      rutaOrigenId: 'ruta-1',
      version: 2,
      esDerivada: true,
      atribucion: 'Basada en la ruta "Ruta del paisaje" de Equipo Trekko',
      titulo: 'Ruta del paisaje',
      paradas: [{ poiId: 'poi-1', orden: 1, duracionVisitaMin: 90 }],
    });

    await render(<PantallaRuta />);
    await fireEvent.press(screen.getByTestId(TESTID.rutaDerivar));

    expect(mockDerivar).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/ruta/[id]',
      params: {
        id: 'ruta-nueva',
        atribucion: 'Basada en la ruta "Ruta del paisaje" de Equipo Trekko',
      },
    });
  });

  it('muestra la atribución cuando llega como parámetro de la ruta', async () => {
    mockParametros = {
      id: 'ruta-nueva',
      atribucion: 'Basada en la ruta "Ruta del paisaje" de Equipo Trekko',
    };

    await render(<PantallaRuta />);

    expect(screen.getByTestId(TESTID.rutaAtribucion)).toBeOnTheScreen();
    expect(
      screen.getByText('Basada en la ruta "Ruta del paisaje" de Equipo Trekko', {
        exact: false,
      }),
    ).toBeOnTheScreen();
  });
});
