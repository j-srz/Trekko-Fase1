import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';

/** Convierte un query param numérico; vacío/ausente queda `undefined`. */
export function aNumeroQuery({
  value,
}: TransformFnParams): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  return Number(value);
}

/**
 * DTO de `GET /pois/cercanos` (E-08, CONTRATO_API_REST §4.2).
 * `lat`/`lng` son obligatorios; el resto es opcional con los límites del
 * contrato. La validación de slugs contra el catálogo ocurre en el service.
 */
export class PoiCercanosQueryDto extends PaginacionDto {
  @ApiProperty({ minimum: -90, maximum: 90, example: 21.8798228 })
  @Transform(aNumeroQuery)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 8 })
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ minimum: -180, maximum: 180, example: -102.2960467 })
  @Transform(aNumeroQuery)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 8 })
  @Min(-180)
  @Max(180)
  lng!: number;

  @ApiPropertyOptional({ minimum: 100, maximum: 50000, default: 5000 })
  @IsOptional()
  @Transform(aNumeroQuery)
  @IsInt()
  @Min(100)
  @Max(50000)
  radioM: number = 5000;

  /** Slugs separados por coma; solo `[a-z0-9-]` (nunca SQL libre). */
  @ApiPropertyOptional({ example: 'restaurante,artesania' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Matches(/^[a-z0-9-]+(?:,[a-z0-9-]+)*$/)
  categoria?: string;

  @ApiPropertyOptional({ minimum: 0, example: 300 })
  @IsOptional()
  @Transform(aNumeroQuery)
  @IsNumber({ allowNaN: false, allowInfinity: false, maxDecimalPlaces: 2 })
  @Min(0)
  costoMax?: number;

  @ApiPropertyOptional({ minimum: 1, example: 1 })
  @IsOptional()
  @Transform(aNumeroQuery)
  @IsInt()
  @Min(1)
  municipioId?: number;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true })
  abiertoEn?: string;

  @ApiPropertyOptional({ enum: ['distancia', 'destacado'], default: 'distancia' })
  @IsOptional()
  @IsIn(['distancia', 'destacado'])
  orden: 'distancia' | 'destacado' = 'distancia';
}
