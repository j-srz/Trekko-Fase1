import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { PayloadAccessToken, TokensAcceso } from '@trekko/contracts';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { AppConfig } from '../../../config/configuration';
import type { RefreshToken } from '../entities/refresh-token.entity';
import type { Usuario } from '../entities/usuario.entity';
import {
  RefreshTokenRepository,
  type NuevoRefreshToken,
} from '../repositories/refresh-token.repository';

/** Datos de la petición que se guardan con el refresh (sin PII extra). */
export interface ContextoSesion {
  ip?: string;
  userAgent?: string;
}

const BYTES_REFRESH = 32;

/**
 * Emisión y rotación de tokens (BACK-02 t2).
 * - access: JWT HS256 con `{ sub, roles, modo }` y TTL `JWT_ACCESS_TTL`.
 * - refresh: 32 bytes aleatorios en base64url; en BD solo su sha256.
 * - familia: identifica la cadena de rotaciones de una sesión.
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppConfig, true>,
    private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  /** Nueva sesión (registro o login): crea una familia nueva. */
  async crearSesion(
    usuario: Usuario,
    contexto: ContextoSesion = {},
  ): Promise<TokensAcceso> {
    return this.emitir(usuario, randomUUID(), contexto);
  }

  /** Busca la fila por el token en claro recibido (nunca se guarda así). */
  async buscarRefresh(token: string): Promise<RefreshToken | null> {
    return this.refreshTokens.buscarPorHash(this.hashearRefresh(token));
  }

  /**
   * Verifica un access token sin lanzar. Lo usan los endpoints `@Publico()`
   * que necesitan reconocer opcionalmente al dueño/admin (OLA-2-B5); un token
   * inválido o vencido se trata como anónimo.
   */
  async verificarAccess(token: string): Promise<PayloadAccessToken | null> {
    try {
      return await this.jwt.verifyAsync<PayloadAccessToken>(token);
    } catch {
      return null;
    }
  }

  /** Revoca la familia completa (logout o detección de robo). */
  async revocarFamilia(familiaId: string): Promise<void> {
    await this.refreshTokens.revocarFamilia(familiaId);
  }

  /**
   * Rotación de una sesión ya validada. Si otro proceso consumió el token
   * antes, se revoca la familia y se responde 401 (detección de reutilización).
   */
  async rotarSesion(
    usuario: Usuario,
    consumido: RefreshToken,
    contexto: ContextoSesion = {},
  ): Promise<TokensAcceso> {
    const refreshToken = this.generarRefreshToken();
    const guardado = await this.refreshTokens.rotar(
      consumido.id,
      this.datosRefresh(usuario.id, consumido.familiaId, refreshToken, contexto),
    );

    if (!guardado) {
      await this.refreshTokens.revocarFamilia(consumido.familiaId);
      throw new UnauthorizedException({
        codigo: 'NO_AUTENTICADO',
        mensaje: 'No autenticado o token inválido.',
      });
    }

    return this.armarTokens(usuario, refreshToken);
  }

  private async emitir(
    usuario: Usuario,
    familiaId: string,
    contexto: ContextoSesion,
  ): Promise<TokensAcceso> {
    const refreshToken = this.generarRefreshToken();
    await this.refreshTokens.crear(
      this.datosRefresh(usuario.id, familiaId, refreshToken, contexto),
    );

    return this.armarTokens(usuario, refreshToken);
  }

  private generarRefreshToken(): string {
    return randomBytes(BYTES_REFRESH).toString('base64url');
  }

  private hashearRefresh(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }

  private datosRefresh(
    usuarioId: string,
    familiaId: string,
    token: string,
    contexto: ContextoSesion,
  ): NuevoRefreshToken {
    const dias = this.config.get('jwt.refreshTtlDias', { infer: true });

    return {
      usuarioId,
      familiaId,
      tokenHash: this.hashearRefresh(token),
      expiraEn: new Date(Date.now() + dias * 24 * 60 * 60 * 1000),
      ip: contexto.ip ?? null,
      userAgent: contexto.userAgent ?? null,
    };
  }

  private async armarTokens(
    usuario: Usuario,
    refreshToken: string,
  ): Promise<TokensAcceso> {
    const ttlSeg = this.config.get('jwt.accessTtlSeg', { infer: true });
    const accessToken = await this.jwt.signAsync(
      {
        sub: usuario.id,
        roles: usuario.roles,
        modo: usuario.modoActivo,
      },
      { expiresIn: ttlSeg },
    );

    // `exp` real del JWT para no desviarnos por milisegundos.
    const decodificado = this.jwt.decode(accessToken) as {
      exp?: number;
    } | null;
    const expSeg =
      decodificado?.exp ?? Math.floor(Date.now() / 1000) + ttlSeg;

    return {
      accessToken,
      refreshToken,
      accessExpiraEn: new Date(expSeg * 1000).toISOString(),
    };
  }
}
