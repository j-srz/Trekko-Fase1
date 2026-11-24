import { ApiProperty } from '@nestjs/swagger';
import { UsuarioPublicoDto } from './usuario-publico.dto';

/** Par de tokens de CONTRATO_API_REST §4.1. */
export class TokensAccesoDto {
  @ApiProperty({ description: 'JWT de acceso (HS256, 15 min).' })
  accessToken!: string;

  @ApiProperty({ description: 'Token opaco de refresh; no es un JWT.' })
  refreshToken!: string;

  @ApiProperty({ format: 'date-time', example: '2026-11-24T18:15:00.000Z' })
  accessExpiraEn!: string;
}

/** 201 de register; 200 de login y refresh. */
export class RespuestaAuthDto {
  @ApiProperty({ type: UsuarioPublicoDto })
  usuario!: UsuarioPublicoDto;

  @ApiProperty({ type: TokensAccesoDto })
  tokens!: TokensAccesoDto;
}
