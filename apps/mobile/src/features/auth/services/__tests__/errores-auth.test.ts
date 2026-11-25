import { ErrorApi } from '@/core/api/error-api';
import { t } from '@/core/i18n/es';

import { describirError } from '../errores-auth';

function errorApi(statusCode: number, codigo: string, detalles?: { campo: string; mensaje: string }[]) {
  return new ErrorApi(statusCode, codigo, 'mensaje del servidor', 'req-1', detalles);
}

describe('describirError (FRONT-03 tarea 3)', () => {
  it('usa un mensaje genérico para 401 y no sugiere si el correo existe', () => {
    const resultado = describirError(errorApi(401, 'CREDENCIALES_INVALIDAS'));

    expect(resultado.mensaje).toBe(t('auth.errores.generico'));
    expect(resultado.mensaje).not.toMatch(/correo|contraseña|existe/i);
    expect(resultado.porCampo).toEqual({});
    expect(resultado.reintentable).toBe(false);
  });

  it('usa el mismo mensaje genérico para 409 (correo en uso)', () => {
    const resultado = describirError(errorApi(409, 'CORREO_EN_USO'));

    expect(resultado.mensaje).toBe(t('auth.errores.generico'));
    expect(resultado.mensaje).not.toMatch(/correo|existe|registrad/i);
  });

  it('explica la suspensión solo en 403 (que llega tras validar la contraseña)', () => {
    expect(describirError(errorApi(403, 'CUENTA_SUSPENDIDA')).mensaje).toBe(
      t('auth.errores.cuentaSuspendida'),
    );
  });

  it('traduce el 429 a la espera de intentos', () => {
    expect(describirError(errorApi(429, 'DEMASIADAS_PETICIONES')).mensaje).toBe(
      t('auth.errores.demasiadosIntentos'),
    );
  });

  it('mapea los detalles 400 a sus campos conocidos', () => {
    const resultado = describirError(
      errorApi(400, 'DATOS_INVALIDOS', [
        { campo: 'correo', mensaje: 'correo inválido' },
        { campo: 'otro', mensaje: 'ignorado' },
      ]),
    );

    expect(resultado.porCampo).toEqual({ correo: 'correo inválido' });
    expect(resultado.mensaje).toBe(t('auth.errores.generico'));
  });

  it('marca los fallos de red como reintentables', () => {
    const resultado = describirError(errorApi(0, 'ERROR_DE_RED'));

    expect(resultado.mensaje).toBe(t('auth.errores.sinConexion'));
    expect(resultado.reintentable).toBe(true);
  });

  it('respalda errores desconocidos con el mensaje común', () => {
    const resultado = describirError(new Error('boom'));

    expect(resultado.mensaje).toBe(t('comun.errorDetalle'));
    expect(resultado.reintentable).toBe(false);
  });
});
