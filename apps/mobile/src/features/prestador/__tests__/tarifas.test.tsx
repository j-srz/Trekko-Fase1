import { render, screen } from '@testing-library/react-native';

import type { FichaDetalle, Tarifa } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockRecargar = jest.fn();
const mockGuardar = jest.fn();
const mockEliminar = jest.fn();
const mockUseTarifas = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack, replace: mockPush }),
  useLocalSearchParams: () => ({ fichaId: '44444444-4444-4444-8444-444444444444' }),
}));

jest.mock('@/features/prestador/hooks/useTarifas', () => ({
  useTarifas: () => mockUseTarifas(),
}));

import PantallaTarifasFicha from '../../../../app/prestador/tarifas/[fichaId]';
import { TESTID } from '../types';

const FICHA = {
  id: '44444444-4444-4444-8444-444444444444',
  nombre: 'Terraza',
  tipo: 'lugar',
  estado: 'publicado',
  esEjemplo: false,
  contacto: {},
  contactoOrigen: null,
  media: [],
} as unknown as FichaDetalle;

const BASE: Tarifa = {
  id: '99999999-9999-4999-8999-999999999999',
  fichaId: FICHA.id,
  nombre: 'Adulto',
  tipoPersona: 'adulto',
  precio: 120,
  moneda: 'MXN',
  unidad: 'persona',
  condiciones: null,
  vigenciaInicio: null,
  vigenciaFin: null,
  esBase: true,
};

const NINO: Tarifa = {
  ...BASE,
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  nombre: 'Niño',
  tipoPersona: 'nino',
  precio: 60,
  esBase: false,
};

function estado(sobre: Record<string, unknown> = {}) {
  return {
    ficha: FICHA,
    tarifas: [BASE, NINO],
    cargando: false,
    errorCarga: null,
    noEncontrada: false,
    guardando: false,
    eliminando: false,
    errorGuardar: null,
    errores: {},
    guardar: mockGuardar,
    eliminar: mockEliminar,
    recargar: mockRecargar,
    limpiarError: jest.fn(),
    ...sobre,
  };
}

describe('Tarifas de una ficha', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockBack.mockReset();
    mockRecargar.mockReset();
    mockGuardar.mockReset();
    mockEliminar.mockReset();
    mockUseTarifas.mockReset();
  });

  it('marca la tarifa base y la explica', async () => {
    mockUseTarifas.mockReturnValue(estado());

    await render(<PantallaTarifasFicha />);

    expect(screen.getByText('Terraza')).toBeOnTheScreen();
    expect(screen.getByText(t('prestador.tarifas.baseBadge'))).toBeOnTheScreen();
    expect(
      screen.getAllByText(t('prestador.tarifas.esBaseAyuda'), { exact: false })
        .length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('Niño').length).toBeGreaterThan(0);
  });

  it('muestra el conflicto de tarifa base como banner claro', async () => {
    mockUseTarifas.mockReturnValue(
      estado({ errorGuardar: t('prestador.tarifas.errorBase') }),
    );

    await render(<PantallaTarifasFicha />);

    expect(screen.getByTestId(TESTID.tarifaError)).toBeOnTheScreen();
    expect(screen.getByText(t('prestador.tarifas.errorBase'))).toBeOnTheScreen();
  });

  it('sin tarifas invita a agregar la primera', async () => {
    mockUseTarifas.mockReturnValue(estado({ tarifas: [] }));

    await render(<PantallaTarifasFicha />);

    expect(screen.getByText(t('prestador.tarifas.sinTarifas'))).toBeOnTheScreen();
  });
});
