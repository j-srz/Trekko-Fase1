import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** POST /auth/refresh y POST /auth/logout (CONTRATO_API_REST §4.1). */
export class RefreshDto {
  @ApiProperty({ description: 'Token opaco devuelto por login/refresh.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  refreshToken!: string;
}
