jest.mock('expo-router', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Link: ({ children }: { children: unknown }) => React.createElement(Text, null, children),
  };
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { t } from '@/core/i18n/es';

import { TESTID } from '../../types';
import { FormularioRegistro } from '../FormularioRegistro';

const registrar = jest.fn();
const servicio = { registrar };
const alEntrar = jest.fn();

beforeEach(() => {
  registrar.mockReset();
  alEntrar.mockReset();
});

describe('FormularioRegistro (FRONT-03 tareas 1 y 4)', () => {
  it('no envía sin aceptar el aviso de privacidad y lo anuncia al lector', async () => {
    await render(<FormularioRegistro alEntrar={alEntrar} servicio={servicio} />);

    await fireEvent.press(screen.getByTestId(TESTID.registroEnviar));

    const avisoError = screen.getByText(t('auth.errores.avisoRequerido'));
    expect(avisoError).toBeOnTheScreen();
    expect(avisoError.props.accessibilityLiveRegion).toBe('polite');
    expect(registrar).not.toHaveBeenCalled();
  });

  it('valida nombre, correo y contraseña antes de enviar', async () => {
    await render(<FormularioRegistro alEntrar={alEntrar} servicio={servicio} />);

    await fireEvent.changeText(screen.getByTestId(TESTID.registroNombre), 'A');
    await fireEvent.changeText(screen.getByTestId(TESTID.registroCorreo), 'ana@');
    await fireEvent.changeText(screen.getByTestId(TESTID.registroPassword), '1234');
    await fireEvent.press(screen.getByTestId(TESTID.registroEnviar));

    expect(screen.getByText(new RegExp(t('auth.errores.nombreCorto')))).toBeOnTheScreen();
    expect(screen.getByText(new RegExp(t('auth.errores.correoInvalido')))).toBeOnTheScreen();
    expect(screen.getByText(new RegExp(t('auth.errores.contrasenaCorta')))).toBeOnTheScreen();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('registra con el aviso aceptado y entra directo (E-01 con sesión)', async () => {
    registrar.mockResolvedValue({});
    await render(<FormularioRegistro alEntrar={alEntrar} servicio={servicio} />);

    await fireEvent.changeText(screen.getByTestId(TESTID.registroNombre), 'Ana Pérez');
    await fireEvent.changeText(screen.getByTestId(TESTID.registroCorreo), 'ana@trekko.mx');
    await fireEvent.changeText(screen.getByTestId(TESTID.registroPassword), 'secreto123');
    await fireEvent.press(screen.getByTestId(TESTID.registroAceptaAviso));

    expect(screen.getByRole('checkbox').props.accessibilityState).toMatchObject({
      checked: true,
    });

    await fireEvent.press(screen.getByTestId(TESTID.registroEnviar));

    await waitFor(() => expect(alEntrar).toHaveBeenCalledTimes(1));
    expect(registrar).toHaveBeenCalledWith({
      nombre: 'Ana Pérez',
      correo: 'ana@trekko.mx',
      password: 'secreto123',
      aceptaAviso: true,
    });
  });

  it('permite mostrar la contraseña y usa teclado de correo', async () => {
    await render(<FormularioRegistro alEntrar={alEntrar} servicio={servicio} />);

    expect(screen.getByTestId(TESTID.registroCorreo).props.keyboardType).toBe('email-address');
    expect(screen.getByLabelText(t('auth.registro.contrasena')).props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByTestId(TESTID.registroMostrarContrasena));

    expect(screen.getByLabelText(t('auth.registro.contrasena')).props.secureTextEntry).toBe(false);
  });
});
