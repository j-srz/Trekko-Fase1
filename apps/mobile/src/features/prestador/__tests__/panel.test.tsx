import { fireEvent, render, screen } from '@testing-library/react-native';

import type { PrestadorPropio } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockRecargar = jest.fn();
const mockUsePrestador = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack, replace: mockPush }),
}));

jest.mock('@/features/prestador/hooks/usePrestador', () => ({
  usePrestador: () => mockUsePrestador(),
}));

import PantallaPanelPrestador from '../../../../app/prestador/index';
import { RUTAS_PRESTADOR, TESTID } from '../types';

const PRESTADOR: PrestadorPropio = {
  id: '11111111-1111-4111-8111-111111111111',
  usuarioId: '22222222-2222-4222-8222-222222222222',
  tipo: 'persona',
  nombre: 'Ana Guía',
  descripcion: null,
  telefono: null,
  whatsapp: null,
  correoContacto: null,
  sitioWeb: null,
  instagram: null,
  idiomas: [],
  verificado: true,
  estado: 'activo',
  creadoEn: '2026-12-09T00:00:00.000Z',
  actualizadoEn: '2026-12-09T00:00:00.000Z',
};

function estado(sobre: Record<string, unknown>) {
  return {
    prestador: null,
    cargando: false,
    errorCarga: null,
    sinPerfil: false,
    recargar: mockRecargar,
    guardando: false,
    errorGuardar: null,
    errores: {},
    crear: jest.fn(),
    actualizar: jest.fn(),
    limpiarError: jest.fn(),
    ...sobre,
  };
}

describe('Panel del prestador', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockBack.mockReset();
    mockRecargar.mockReset();
    mockUsePrestador.mockReset();
  });

  it('sin perfil muestra la explicación y el alta', async () => {
    mockUsePrestador.mockReturnValue(estado({ sinPerfil: true }));

    await render(<PantallaPanelPrestador />);

    expect(screen.getByText(t('prestador.sinPerfilTitulo'))).toBeOnTheScreen();
    expect(screen.getByText(t('prestador.sinPerfilDetalle'))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(TESTID.panelRegistrarme));

    expect(mockPush).toHaveBeenCalledWith(RUTAS_PRESTADOR.registro);
  });

  it('con perfil muestra verificación y los accesos', async () => {
    mockUsePrestador.mockReturnValue(
      estado({ prestador: PRESTADOR, sinPerfil: false }),
    );

    await render(<PantallaPanelPrestador />);

    expect(screen.getByText('Ana Guía')).toBeOnTheScreen();
    expect(screen.getByText(t('prestador.verificado'))).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.panelNegocio)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.panelServicios)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.panelActividades)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.panelTarifas)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.panelFotos)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.panelSuscripcion)).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(TESTID.panelServicios));

    expect(mockPush).toHaveBeenCalledWith(RUTAS_PRESTADOR.servicios);
  });

  it('sin verificación muestra la insignia pendiente', async () => {
    mockUsePrestador.mockReturnValue(
      estado({
        prestador: { ...PRESTADOR, verificado: false },
        sinPerfil: false,
      }),
    );

    await render(<PantallaPanelPrestador />);

    expect(
      screen.getByText(t('prestador.pendienteVerificacion')),
    ).toBeOnTheScreen();
  });
});
