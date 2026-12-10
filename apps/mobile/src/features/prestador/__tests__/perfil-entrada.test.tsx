import { fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/core/i18n/es';

const mockPush = jest.fn();
const mockSetParams = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, setParams: mockSetParams }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/features/auth/hooks/useSesion', () => ({
  useSesion: () => ({
    usuario: { nombre: 'Ana Pérez' },
    cerrarSesion: jest.fn(),
  }),
}));

import PantallaPerfil from '../../../../app/(tabs)/perfil';
import { RUTAS_PRESTADOR, TESTID } from '../types';

describe('entrada al panel del prestador desde Cuenta', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockSetParams.mockReset();
  });

  it('muestra «Soy prestador» y abre el panel', async () => {
    await render(<PantallaPerfil />);

    expect(screen.getByText(t('prestador.entradaCuenta'))).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId(TESTID.entradaPerfil));

    expect(mockPush).toHaveBeenCalledWith(RUTAS_PRESTADOR.panel);
  });
});
