import { act, renderHook } from '@testing-library/react-native';

import { ErrorApi } from '@/core/api/error-api';
import { t } from '@/core/i18n/es';

import type { EstadoUseLogin } from '../useLogin';
import { useLogin } from '../useLogin';

const iniciarSesion = jest.fn();
const servicio = { iniciarSesion };

async function montarHook(): Promise<{ current: EstadoUseLogin }> {
  const { result } = await renderHook(() => useLogin({ servicio }));
  // RNTL 14 asigna `result.current` en un efecto: se vacía la cola tras montar.
  await act(async () => undefined);
  return result;
}

async function completarFormulario(result: { current: EstadoUseLogin }): Promise<void> {
  await act(async () => {
    result.current.cambiarCorreo('ana@trekko.mx');
    result.current.cambiarPassword('secreto123');
  });
}

beforeEach(() => {
  iniciarSesion.mockReset();
});

describe('useLogin (FRONT-03 tarea 4)', () => {
  it('valida localmente y no llama al servicio con datos incompletos', async () => {
    const result = await montarHook();

    let exito = true;
    await act(async () => {
      exito = await result.current.enviar();
    });

    expect(exito).toBe(false);
    expect(iniciarSesion).not.toHaveBeenCalled();
    expect(result.current.errores.correo).toBe(t('auth.errores.correoRequerido'));
    expect(result.current.errores.password).toBe(t('auth.errores.contrasenaRequerida'));
  });

  it('inicia sesión con los valores capturados', async () => {
    iniciarSesion.mockResolvedValue({});
    const result = await montarHook();
    await completarFormulario(result);

    let exito = false;
    await act(async () => {
      exito = await result.current.enviar();
    });

    expect(exito).toBe(true);
    expect(iniciarSesion).toHaveBeenCalledTimes(1);
    expect(iniciarSesion).toHaveBeenCalledWith({
      correo: 'ana@trekko.mx',
      password: 'secreto123',
    });
    expect(result.current.errorGeneral).toBeNull();
  });

  it('muestra un mensaje genérico ante un 401', async () => {
    iniciarSesion.mockRejectedValue(
      new ErrorApi(401, 'CREDENCIALES_INVALIDAS', 'Credenciales inválidas.', null),
    );
    const result = await montarHook();
    await completarFormulario(result);

    await act(async () => {
      await result.current.enviar();
    });

    expect(result.current.errorGeneral).toBe(t('auth.errores.generico'));
    expect(result.current.errores).toEqual({});
    expect(result.current.reintentable).toBe(false);
  });

  it('marca los fallos de red como reintentables', async () => {
    iniciarSesion.mockRejectedValue(new ErrorApi(0, 'ERROR_DE_RED', 'Sin red.', null));
    const result = await montarHook();
    await completarFormulario(result);

    await act(async () => {
      await result.current.enviar();
    });

    expect(result.current.errorGeneral).toBe(t('auth.errores.sinConexion'));
    expect(result.current.reintentable).toBe(true);
  });

  it('un doble toque no duplica la petición', async () => {
    let resolver: (valor: unknown) => void = () => undefined;
    const pendiente = new Promise((resolverPromesa) => {
      resolver = resolverPromesa;
    });
    iniciarSesion.mockImplementation(() => pendiente);

    const result = await montarHook();
    await completarFormulario(result);

    let primera: Promise<boolean> | undefined;
    let segunda: Promise<boolean> | undefined;
    await act(async () => {
      primera = result.current.enviar();
      segunda = result.current.enviar();
    });

    expect(iniciarSesion).toHaveBeenCalledTimes(1);
    expect(result.current.enviando).toBe(true);
    await expect(segunda).resolves.toBe(false);

    await act(async () => {
      resolver({});
      await primera;
    });

    await expect(primera).resolves.toBe(true);
    expect(result.current.enviando).toBe(false);
  });
});
