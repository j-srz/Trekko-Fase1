import { fireEvent, render, screen } from '@testing-library/react-native';

import type { PrestadorDetalle } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import { TESTID, testIdOfertaPrestador } from '../types';

const mockBack = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'prestador-1' }),
  useRouter: () => ({ back: mockBack, push: mockPush }),
}));

jest.mock('@/core/conectividad/use-conectividad', () => ({
  useConectividad: () => ({ conectado: true }),
}));

const PRESTADOR: PrestadorDetalle = {
  id: 'prestador-1',
  tipo: 'persona',
  nombre: 'Guía local',
  descripcion: 'Especialista en rutas del centro.',
  telefono: null,
  whatsapp: '+524491234567',
  correoContacto: 'guia@trekko.test',
  sitioWeb: null,
  instagram: '@guia',
  idiomas: ['español', 'inglés'],
  verificado: true,
  estado: 'activo',
  creadoEn: '2026-12-01T10:00:00.000Z',
  actualizadoEn: '2026-12-01T10:00:00.000Z',
  servicios: [
    {
      id: 'servicio-1',
      prestadorId: 'prestador-1',
      lugarId: null,
      nombre: 'Tour del centro',
      clase: 'tour',
      modalidad: 'punto_encuentro',
      precio: 250,
      unidadPrecio: 'persona',
      duracionMin: 90,
      estado: 'publicado',
      esEjemplo: false,
    },
  ],
};

let mockEstado = {
  prestador: null as PrestadorDetalle | null,
  cargando: false,
  error: null as string | null,
  sinRed: false,
  noEncontrado: false,
  recargar: jest.fn(),
};

jest.mock('@/features/fichas/hooks/usePrestadorPublico', () => ({
  usePrestadorPublico: () => mockEstado,
}));

import PantallaPrestadorPublico from '../../../../app/prestador-publico/[id]';

describe('perfil público del prestador (OLA-2)', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockPush.mockReset();
    mockEstado = { ...mockEstado, prestador: PRESTADOR, noEncontrado: false };
  });

  it('muestra verificación, idiomas, contacto y servicios', async () => {
    await render(<PantallaPrestadorPublico />);

    expect(screen.getByRole('header', { name: 'Guía local' })).toBeOnTheScreen();
    expect(screen.getByText(t('prestadorPublico.verificado'))).toBeOnTheScreen();
    expect(screen.getByText('español, inglés')).toBeOnTheScreen();
    expect(screen.getByText(t('catalogo.contacto.origenPrestador'))).toBeOnTheScreen();
    expect(screen.getByText('guia@trekko.test', { exact: false })).toBeOnTheScreen();
  });

  it('navega a la ficha del servicio publicado', async () => {
    await render(<PantallaPrestadorPublico />);

    await fireEvent.press(screen.getByTestId(testIdOfertaPrestador('servicio-1')));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/ficha/[id]',
      params: { id: 'servicio-1' },
    });
  });

  it('sin prestador muestra el estado vacío con volver', async () => {
    mockEstado = { ...mockEstado, prestador: null, noEncontrado: true };
    await render(<PantallaPrestadorPublico />);

    expect(screen.getByTestId(TESTID.prestadorPublicoVacio)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('prestadorPublico.volver') }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
