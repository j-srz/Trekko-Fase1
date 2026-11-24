import { UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Rol } from '@trekko/contracts';
import type { Usuario } from '../../entities/usuario.entity';
import { AuthService } from '../auth.service';
import { TokenService } from '../token.service';
import { UsuariosService } from '../usuarios.service';

function crearServicio(): {
  servicio: AuthService;
  usuarios: {
    buscarPorCorreoConHash: jest.Mock;
    verificarPassword: jest.Mock;
    generarHashFicticio: jest.Mock;
    otorgarRol: jest.Mock;
    retirarRol: jest.Mock;
  };
} {
  const usuarios = {
    buscarPorCorreoConHash: jest.fn(),
    verificarPassword: jest.fn(),
    generarHashFicticio: jest.fn().mockResolvedValue('hash-ficticio'),
    otorgarRol: jest.fn(),
    retirarRol: jest.fn(),
  };
  const eventos = { emit: jest.fn() };

  return {
    servicio: new AuthService(
      usuarios as unknown as UsuariosService,
      {} as TokenService,
      eventos as unknown as EventEmitter2,
    ),
    usuarios,
  };
}

async function respuestaDe(promesa: Promise<unknown>): Promise<unknown> {
  try {
    await promesa;
  } catch (error: unknown) {
    if (error instanceof UnauthorizedException) {
      return error.getResponse();
    }
    throw error;
  }
  throw new Error('Se esperaba un UnauthorizedException');
}

describe('AuthService (BACK-02 t4/t9)', () => {
  it('no permite otorgar ni retirar admin por la API pública', async () => {
    const { servicio, usuarios } = crearServicio();

    await expect(servicio.otorgarRol('u-1', Rol.Admin)).rejects.toMatchObject({
      response: { codigo: 'SIN_PERMISO' },
    });
    await expect(servicio.retirarRol('u-1', Rol.Admin)).rejects.toMatchObject({
      response: { codigo: 'SIN_PERMISO' },
    });
    expect(usuarios.otorgarRol).not.toHaveBeenCalled();
    expect(usuarios.retirarRol).not.toHaveBeenCalled();
  });

  it('da el mismo 401 para correo inexistente que para contraseña mala', async () => {
    const { servicio, usuarios } = crearServicio();

    usuarios.buscarPorCorreoConHash.mockResolvedValue(null);
    usuarios.verificarPassword.mockResolvedValue(false);
    const inexistente = await respuestaDe(
      servicio.login({ correo: 'nadie@trekko.test', password: 'loquesea' }),
    );

    const existente = {
      id: 'u-1',
      hashPassword: 'hash-real',
    } as unknown as Usuario;
    usuarios.buscarPorCorreoConHash.mockResolvedValue(existente);
    usuarios.verificarPassword.mockResolvedValue(false);
    const malaPassword = await respuestaDe(
      servicio.login({ correo: 'ana@trekko.test', password: 'incorrecta' }),
    );

    expect(inexistente).toEqual({
      codigo: 'CREDENCIALES_INVALIDAS',
      mensaje: 'Correo o contraseña incorrectos.',
    });
    expect(malaPassword).toEqual(inexistente);
  });
});
