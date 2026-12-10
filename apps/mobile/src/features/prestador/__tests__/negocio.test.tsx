import { render, screen } from '@testing-library/react-native';

import type { Lugar, NegocioPropio } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockRecargar = jest.fn();
const mockGuardar = jest.fn();
const mockUseNegocio = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack, replace: mockPush }),
}));

jest.mock('@/features/prestador/hooks/useNegocio', () => ({
  useNegocio: () => mockUseNegocio(),
}));

jest.mock('@/features/prestador/hooks/useOpcionesCatalogo', () => ({
  useOpcionesCatalogo: () => ({ categorias: [], municipios: [], cargando: false }),
}));

import PantallaNegocio from '../../../../app/prestador/negocio';
import { TESTID } from '../types';

const NEGOCIO: NegocioPropio = {
  id: '33333333-3333-4333-8333-333333333333',
  nombre: 'Casa Trekko',
  categoria: { id: 2, slug: 'hospedaje', nombre: 'Hospedaje' },
  contacto: { telefono: '+524491234567' },
  verificado: true,
  propietarioId: '22222222-2222-4222-8222-222222222222',
  prestadorId: '11111111-1111-4111-8111-111111111111',
  suscripcion: null,
  creadoEn: '2026-12-09T00:00:00.000Z',
  actualizadoEn: '2026-12-09T00:00:00.000Z',
};

const LUGAR = {
  id: '44444444-4444-4444-8444-444444444444',
  nombre: 'Terraza',
  estado: 'publicado',
} as unknown as Lugar;

function estado(sobre: Record<string, unknown>) {
  return {
    negocio: NEGOCIO,
    negocios: [NEGOCIO],
    lugares: [],
    cargando: false,
    errorCarga: null,
    sinPrestador: false,
    sinNegocio: false,
    recargar: mockRecargar,
    guardando: false,
    errorGuardar: null,
    errores: {},
    guardar: mockGuardar,
    limpiarError: jest.fn(),
    ...sobre,
  };
}

describe('Mi negocio', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockBack.mockReset();
    mockRecargar.mockReset();
    mockGuardar.mockReset();
    mockUseNegocio.mockReset();
  });

  it('sin suscripción explica que se contrata con el equipo', async () => {
    mockUseNegocio.mockReturnValue(estado({ lugares: [LUGAR] }));

    await render(<PantallaNegocio />);

    expect(screen.getByTestId(TESTID.negocioSuscripcion)).toBeOnTheScreen();
    expect(
      screen.getByText(t('prestador.suscripcion.sinSuscripcionDetalle')),
    ).toBeOnTheScreen();
    expect(screen.getByText('Terraza')).toBeOnTheScreen();
  });

  it('con suscripción muestra plan, estado y vigencia', async () => {
    mockUseNegocio.mockReturnValue(
      estado({
        negocio: {
          ...NEGOCIO,
          suscripcion: {
            plan: 'premium',
            estado: 'activa',
            vigenciaInicio: '2026-01-01',
            vigenciaFin: '2026-12-31',
          },
        },
      }),
    );

    await render(<PantallaNegocio />);

    expect(screen.getByText(t('prestador.suscripcion.planes.premium'))).toBeOnTheScreen();
    expect(screen.getByText(t('prestador.suscripcion.estados.activa'))).toBeOnTheScreen();
    expect(screen.getByText('2026-01-01 → 2026-12-31')).toBeOnTheScreen();
    expect(screen.getByText(t('prestador.negocio.sinLugares'))).toBeOnTheScreen();
  });

  it('sin prestador ofrece volver al panel', async () => {
    mockUseNegocio.mockReturnValue(
      estado({ negocio: null, negocios: [], sinPrestador: true }),
    );

    await render(<PantallaNegocio />);

    expect(screen.getByText(t('prestador.negocio.sinPrestador'))).toBeOnTheScreen();
  });
});
