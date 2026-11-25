import { t } from '@/core/i18n/es';

import {
  bytesUtf8,
  hayErrores,
  validarCorreo,
  validarLogin,
  validarNombre,
  validarPassword,
  validarRegistro,
} from '../validacion';

describe('validación local de acceso (FRONT-03 tarea 1)', () => {
  it('cuenta bytes UTF-8 de textos ASCII y multibyte', () => {
    expect(bytesUtf8('abc')).toBe(3);
    expect(bytesUtf8('á')).toBe(2);
    expect(bytesUtf8('€')).toBe(3);
    expect(bytesUtf8('😀')).toBe(4);
  });

  it('exige un correo con formato válido', () => {
    expect(validarCorreo('')).toBe(t('auth.errores.correoRequerido'));
    expect(validarCorreo('   ')).toBe(t('auth.errores.correoRequerido'));
    expect(validarCorreo('ana@')).toBe(t('auth.errores.correoInvalido'));
    expect(validarCorreo('ana trekko.mx')).toBe(t('auth.errores.correoInvalido'));
    expect(validarCorreo('ana@trekko.mx')).toBeUndefined();
  });

  it('exige contraseña de al menos 8 caracteres', () => {
    expect(validarPassword('')).toBe(t('auth.errores.contrasenaRequerida'));
    expect(validarPassword('1234567')).toBe(t('auth.errores.contrasenaCorta'));
    expect(validarPassword('12345678')).toBeUndefined();
  });

  it('limita la contraseña a 72 bytes UTF-8, no a 72 caracteres', () => {
    // 36 'á' = 72 bytes y 36 caracteres: válido.
    expect(validarPassword('á'.repeat(36))).toBeUndefined();
    // 37 'á' = 74 bytes aunque solo tenga 37 caracteres: inválido.
    expect(validarPassword('á'.repeat(37))).toBe(t('auth.errores.contrasenaLarga'));
    expect(validarPassword('a'.repeat(72))).toBeUndefined();
    expect(validarPassword('a'.repeat(73))).toBe(t('auth.errores.contrasenaLarga'));
  });

  it('exige un nombre de 2 a 80 caracteres', () => {
    expect(validarNombre('')).toBe(t('auth.errores.nombreRequerido'));
    expect(validarNombre('   ')).toBe(t('auth.errores.nombreRequerido'));
    expect(validarNombre(' A ')).toBe(t('auth.errores.nombreCorto'));
    expect(validarNombre('Ana')).toBeUndefined();
    expect(validarNombre('a'.repeat(80))).toBeUndefined();
    expect(validarNombre('a'.repeat(81))).toBe(t('auth.errores.nombreLargo'));
  });

  it('valida login sin pedir nombre ni aviso', () => {
    expect(validarLogin({ correo: '', password: '' })).toEqual({
      correo: t('auth.errores.correoRequerido'),
      password: t('auth.errores.contrasenaRequerida'),
    });
    expect(validarLogin({ correo: 'ana@trekko.mx', password: '12345678' })).toEqual({});
  });

  it('no permite registro sin aceptar el aviso de privacidad', () => {
    const errores = validarRegistro({
      nombre: 'Ana',
      correo: 'ana@trekko.mx',
      password: '12345678',
      aceptaAviso: false,
    });

    expect(errores).toEqual({ aceptaAviso: t('auth.errores.avisoRequerido') });
  });

  it('acepta un registro completo y detecta errores presentes', () => {
    expect(
      validarRegistro({
        nombre: 'Ana',
        correo: 'ana@trekko.mx',
        password: '12345678',
        aceptaAviso: true,
      }),
    ).toEqual({});
    expect(hayErrores({})).toBe(false);
    expect(hayErrores({ correo: 'x' })).toBe(true);
  });
});
