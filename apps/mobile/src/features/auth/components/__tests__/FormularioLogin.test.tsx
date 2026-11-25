import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ErrorApi } from '@/core/api/error-api';
import { t } from '@/core/i18n/es';

import { TESTID } from '../../types';
import { FormularioLogin } from '../FormularioLogin';

const iniciarSesion = jest.fn();
const servicio = { iniciarSesion };
const alEntrar = jest.fn();

async function llenarFormulario(): Promise<void> {
  await fireEvent.changeText(screen.getByTestId(TESTID.loginCorreo), 'ana@trekko.mx');
  await fireEvent.changeText(screen.getByTestId(TESTID.loginPassword), 'secreto123');
}

beforeEach(() => {
  iniciarSesion.mockReset();
  alEntrar.mockReset();
});

describe('FormularioLogin (FRONT-03 tarea 4)', () => {
  it('usa teclado de correo y permite mostrar la contraseña', async () => {
    await render(<FormularioLogin alEntrar={alEntrar} servicio={servicio} />);

    expect(screen.getByTestId(TESTID.loginCorreo).props.keyboardType).toBe('email-address');
    expect(screen.getByLabelText(t('auth.login.contrasena')).props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByTestId(TESTID.loginMostrarContrasena));

    expect(screen.getByLabelText(t('auth.login.contrasena')).props.secureTextEntry).toBe(false);
    expect(screen.getByLabelText(t('auth.comun.ocultarContrasena'))).toBeOnTheScreen();
  });

  it('muestra el 401 con mensaje genérico y sin sugerir si el correo existe', async () => {
    iniciarSesion.mockRejectedValue(
      new ErrorApi(401, 'CREDENCIALES_INVALIDAS', 'Credenciales inválidas.', null),
    );
    await render(<FormularioLogin alEntrar={alEntrar} servicio={servicio} />);
    await llenarFormulario();

    await fireEvent.press(screen.getByTestId(TESTID.loginEnviar));

    await waitFor(() =>
      expect(screen.getByText(t('auth.errores.generico'))).toBeOnTheScreen(),
    );
    expect(screen.getByRole('alert')).toBeOnTheScreen();
    expect(alEntrar).not.toHaveBeenCalled();
  });

  it('ofrece Reintentar tras un fallo de red y completa el login', async () => {
    iniciarSesion
      .mockRejectedValueOnce(new ErrorApi(0, 'ERROR_DE_RED', 'Sin red.', null))
      .mockResolvedValueOnce({});
    await render(<FormularioLogin alEntrar={alEntrar} servicio={servicio} />);
    await llenarFormulario();

    await fireEvent.press(screen.getByTestId(TESTID.loginEnviar));

    await waitFor(() => expect(screen.getByText(t('comun.reintentar'))).toBeOnTheScreen());

    await fireEvent.press(screen.getByText(t('comun.reintentar')));

    await waitFor(() => expect(alEntrar).toHaveBeenCalledTimes(1));
    expect(iniciarSesion).toHaveBeenCalledTimes(2);
  });

  it('deshabilita el botón mientras hay petición y no duplica el envío', async () => {
    let resolver: (valor: unknown) => void = () => undefined;
    iniciarSesion.mockImplementation(
      () =>
        new Promise((resolverPromesa) => {
          resolver = resolverPromesa;
        }),
    );
    await render(<FormularioLogin alEntrar={alEntrar} servicio={servicio} />);
    await llenarFormulario();

    await fireEvent.press(screen.getByTestId(TESTID.loginEnviar));
    await fireEvent.press(screen.getByTestId(TESTID.loginEnviar));

    expect(iniciarSesion).toHaveBeenCalledTimes(1);
    expect(screen.getByText(t('auth.login.enviando'))).toBeOnTheScreen();

    await act(async () => {
      resolver({});
    });

    await waitFor(() => expect(alEntrar).toHaveBeenCalledTimes(1));
  });
});
