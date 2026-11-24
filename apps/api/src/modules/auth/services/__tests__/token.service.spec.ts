import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Rol } from '@trekko/contracts';
import { createHash } from 'node:crypto';
import { AppConfig } from '../../../../config/configuration';
import type { RefreshToken } from '../../entities/refresh-token.entity';
import type { Usuario } from '../../entities/usuario.entity';
import type {
  NuevoRefreshToken,
  RefreshTokenRepository,
} from '../../repositories/refresh-token.repository';
import { TokenService } from '../token.service';

const usuario = {
  id: '11111111-1111-4111-8111-111111111111',
  roles: [Rol.Explorador],
  modoActivo: Rol.Explorador,
} as unknown as Usuario;

function crearServicio(): {
  servicio: TokenService;
  jwt: { signAsync: jest.Mock; decode: jest.Mock };
  repo: {
    crear: jest.Mock;
    rotar: jest.Mock;
    revocarFamilia: jest.Mock;
  };
} {
  const jwt = {
    signAsync: jest.fn().mockResolvedValue('jwt-de-acceso'),
    decode: jest.fn().mockReturnValue({ exp: 1_800_000_000 }),
  };
  const config = {
    get: jest.fn((clave: string) =>
      clave === 'jwt.refreshTtlDias' ? 30 : 900,
    ),
  };
  const repo = {
    crear: jest.fn().mockResolvedValue({}),
    rotar: jest.fn(),
    revocarFamilia: jest.fn().mockResolvedValue(1),
  };

  return {
    servicio: new TokenService(
      jwt as unknown as JwtService,
      config as unknown as ConfigService<AppConfig, true>,
      repo as unknown as RefreshTokenRepository,
    ),
    jwt,
    repo,
  };
}

describe('TokenService (BACK-02 t2)', () => {
  it('guarda solo el sha256 del refresh de 32 bytes y firma el access', async () => {
    const { servicio, repo } = crearServicio();

    const tokens = await servicio.crearSesion(usuario);

    expect(tokens.refreshToken).toHaveLength(43); // 32 bytes en base64url
    expect(tokens.accessToken).toBe('jwt-de-acceso');
    expect(tokens.accessExpiraEn).toBe(
      new Date(1_800_000_000 * 1000).toISOString(),
    );

    const guardado = repo.crear.mock.calls[0][0] as NuevoRefreshToken;
    expect(guardado.tokenHash).toBe(
      createHash('sha256').update(tokens.refreshToken).digest('hex'),
    );
    expect(guardado.tokenHash).not.toBe(tokens.refreshToken);
    expect(guardado.familiaId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('rotación concurrente fallida revoca la familia y responde 401', async () => {
    const { servicio, repo } = crearServicio();
    repo.rotar.mockResolvedValue(null);
    const fila = {
      id: 'fila-vieja',
      familiaId: 'familia-1',
    } as RefreshToken;

    await expect(servicio.rotarSesion(usuario, fila)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(repo.revocarFamilia).toHaveBeenCalledWith('familia-1');
  });
});
