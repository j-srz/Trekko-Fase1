import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RefreshToken } from '../entities/refresh-token.entity';

/** Datos de una fila nueva de refresh token (siempre con el hash, nunca el token). */
export interface NuevoRefreshToken {
  usuarioId: string;
  familiaId: string;
  tokenHash: string;
  expiraEn: Date;
  ip: string | null;
  userAgent: string | null;
}

/**
 * ÚNICO acceso a `refresh_token` (01 §2.2 R3). La rotación se hace en una
 * transacción para que "marcar usado + crear el siguiente" sea atómico.
 */
@Injectable()
export class RefreshTokenRepository {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly repositorio: Repository<RefreshToken>,
  ) {}

  async crear(datos: NuevoRefreshToken): Promise<RefreshToken> {
    return this.repositorio.save(this.repositorio.create(datos));
  }

  async buscarPorHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.repositorio.findOne({ where: { tokenHash } });
  }

  async buscarPorId(id: string): Promise<RefreshToken | null> {
    return this.repositorio.findOne({ where: { id } });
  }

  /**
   * Rotación atómica: marca el token consumido solo si sigue vigente y crea el
   * siguiente en la misma familia. Devuelve `null` si otro proceso lo consumió
   * antes (señal de reutilización concurrente).
   */
  async rotar(
    consumidoId: string,
    siguiente: NuevoRefreshToken,
  ): Promise<RefreshToken | null> {
    return this.repositorio.manager.transaction(async (gestor) => {
      const resultado = await gestor
        .createQueryBuilder()
        .update(RefreshToken)
        .set({ usadoEn: () => 'now()' })
        .where('id = :consumidoId', { consumidoId })
        .andWhere('usado_en IS NULL')
        .andWhere('revocado_en IS NULL')
        .andWhere('expira_en > now()')
        .execute();

      if ((resultado.affected ?? 0) === 0) {
        return null;
      }

      return gestor.save(gestor.create(RefreshToken, siguiente));
    });
  }

  /** Revoca toda la cadena de una sesión; idempotente. */
  async revocarFamilia(familiaId: string): Promise<number> {
    const resultado = await this.repositorio
      .createQueryBuilder()
      .update(RefreshToken)
      .set({ revocadoEn: () => 'now()' })
      .where('familia_id = :familiaId', { familiaId })
      .andWhere('revocado_en IS NULL')
      .execute();

    return resultado.affected ?? 0;
  }
}
