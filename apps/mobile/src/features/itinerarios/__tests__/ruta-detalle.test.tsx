import { fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/core/i18n/es';

import type { RutaVista } from '../types';
import { TESTID } from '../types';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockUsar = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'ruta-1' }),
  useRouter: () => ({ back: mockBack, push: mockPush, replace: mockReplace }),
}));

jest.mock('@/core/conectividad/use-conectividad', () => ({
  useConectividad: () => ({ conectado: true }),
}));

let mockEstadoRuta: {
  ruta: RutaVista | null;
  cargando: boolean;
  usando: boolean;
  error: string | null;
  guardado: null;
  usar: typeof mockUsar;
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
    },
  ],
};

function estadoRuta(parcial: Partial<typeof mockEstadoRuta> = {}) {
  return {
    ruta: RUTA,
    cargando: false,
    usando: false,
    error: null,
    guardado: null,
    usar: mockUsar,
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
    mockEstadoRuta = estadoRuta();
  });

  it('muestra la información disponible y el respaldo visual para la portada', async () => {
    await render(<PantallaRuta />);

    expect(screen.getByTestId(TESTID.rutaDetalle)).toBeOnTheScreen();
    expect(screen.getByText(RUTA.titulo)).toBeOnTheScreen();
    expect(screen.getByText('Un recorrido entre lugares del municipio.')).toBeOnTheScreen();
    expect(screen.getByText('Presa')).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.rutaFecha)).toBeOnTheScreen();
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
});
