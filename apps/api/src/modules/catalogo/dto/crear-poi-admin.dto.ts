import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PATRON_TELEFONO_E164 } from '@trekko/contracts';
import type { Horario } from '@trekko/contracts';
import {
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  Validate,
} from 'class-validator';
import { HorarioValidoConstraint } from './horario.dto';

/** POST /admin/pois (A-02). `destacado`, `activo` y `fotos` no se aceptan. */
export class CrearPoiAdminDto {
  @ApiProperty({ example: 'Mirador de la Sierra', minLength: 2, maxLength: 150 })
  @IsString()
  @Length(2, 150)
  nombre!: string;

  @ApiPropertyOptional({ maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  descripcion?: string;

  @ApiProperty({ example: 'atractivo' })
  @IsString()
  @Length(1, 60)
  categoriaSlug!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  municipioId!: number;

  @ApiProperty({ example: 21.88, description: 'Latitud dentro de Aguascalientes.' })
  @IsNumber({ maxDecimalPlaces: 7 })
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ example: -102.3, description: 'Longitud dentro de Aguascalientes.' })
  @IsNumber({ maxDecimalPlaces: 7 })
  @Min(-180)
  @Max(180)
  lng!: number;

  @ApiPropertyOptional({ example: 150, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costoPromedio?: number;

  @ApiPropertyOptional({ example: 90, minimum: 1, maximum: 1440 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  duracionVisitaMin?: number;

  @ApiPropertyOptional({
    description:
      'Horario del contrato §4.2. {} = desconocido. Se exigen los siete días.',
  })
  @IsOptional()
  @IsObject()
  @Validate(HorarioValidoConstraint)
  horario?: Horario;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @IsString()
  @Matches(PATRON_TELEFONO_E164, {
    message: 'telefono debe tener formato E.164 (p. ej. +524491234567)',
  })
  telefono?: string;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @IsString()
  @Matches(PATRON_TELEFONO_E164, {
    message: 'whatsapp debe tener formato E.164 (p. ej. +524491234567)',
  })
  whatsapp?: string;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  direccion?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  negocioId?: string;
}
