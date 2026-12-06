import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { TESTID } from '../types';

const mockCerrarSesion = jest.fn();
const mockPush = jest.fn();
const mockSetParams = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, setParams: mockSetParams }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/features/auth/hooks/useSesion', () => ({
  useSesion: () => ({
    usuario: { nombre: 'Ana Pérez' },
    cerrarSesion: mockCerrarSesion,
  }),
}));

import PantallaPerfil from '../../../../app/(tabs)/perfil';

describe('cierre de sesión en Perfil (FRONT-03 tarea 6)', () => {
  beforeEach(() => {
    mockCerrarSesion.mockReset();
    mockCerrarSesion.mockResolvedValue(undefined);
    mockPush.mockReset();
    mockSetParams.mockReset();
  });

  it('muestra el usuario y el botón accesible de cerrar sesión', async () => {
    await render(<PantallaPerfil />);

    expect(screen.getByText('Ana Pérez')).toBeOnTheScreen();
    expect(screen.getByText(cadenas.perfil.cerrarSesionDetalle)).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: cadenas.perfil.cerrarSesion }),
    ).toBeOnTheScreen();
  });

  it('al pulsar, delega el cierre (logout + limpieza local)', async () => {
    await render(<PantallaPerfil />);

    await fireEvent.press(screen.getByTestId(TESTID.perfilCerrarSesion));

    await waitFor(() => expect(mockCerrarSesion).toHaveBeenCalledTimes(1));
  });

  it('abre la edición del nombre visible (PATCH /perfil)', async () => {
    await render(<PantallaPerfil />);

    await fireEvent.press(screen.getByTestId(TESTID.perfilEditar));

    expect(mockPush).toHaveBeenCalledWith('/perfil/editar');
  });
});
