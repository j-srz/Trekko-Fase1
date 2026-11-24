import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';
import { aNumeroQuery } from './poi-cercanos.query.dto';

/**
 * DTO de `GET /pois` (E-10): listado y delta para la caché local.
 * Con `actualizadoDesde` se incluyen POIs inactivos (baja lógica).
 */
export class PoiListadoQueryDto extends PaginacionDto {
  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Transform(aNumeroQuery)
  @IsInt()
  @Min(1)
  municipioId?: number;

  @ApiPropertyOptional({ example: 'restaurante,artesania' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Matches(/^[a-z0-9-]+(?:,[a-z0-9-]+)*$/)
  categoria?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @Transform(aNumeroQuery)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 })
  @Min(0)
  costoMax?: number;

  @ApiPropertyOptional({ maxLength: 80, description: 'Búsqueda por nombre o descripción.' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;

  /** ISO 8601; devuelve `updated_at > actualizadoDesde` (B0103-08). */
  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true })
  actualizadoDesde?: string;
}
