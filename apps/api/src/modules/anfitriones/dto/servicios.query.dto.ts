import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import type {
  ClaseServicio,
  ModoActividad,
} from '@trekko/contracts';

const CLASES: ClaseServicio[] = [
  'guia',
  'tour',
  'taller',
  'renta',
  'transporte',
  'fotografia',
];
const MODOS: ModoActividad[] = ['autoguiada', 'con_prestador'];

class PaginacionOla2Dto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;
}

/** GET /servicios. */
export class ServiciosQueryDto extends PaginacionOla2Dto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  destinoId?: number;

  @ApiPropertyOptional({ example: 'guia' })
  @IsOptional()
  @IsString()
  categoria?: string;

  @ApiPropertyOptional({ enum: CLASES })
  @IsOptional()
  @IsIn(CLASES)
  clase?: ClaseServicio;

  @ApiPropertyOptional({ format: 'uuid', description: 'Filtra por lugar/POI.' })
  @IsOptional()
  @IsUUID()
  lugarId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  prestadorId?: string;

  @ApiPropertyOptional({ example: 'lancha' })
  @IsOptional()
  @IsString()
  q?: string;
}

/** GET /actividades. */
export class ActividadesQueryDto extends PaginacionOla2Dto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  destinoId?: number;

  @ApiPropertyOptional({ example: 'aventura' })
  @IsOptional()
  @IsString()
  categoria?: string;

  @ApiPropertyOptional({ enum: MODOS })
  @IsOptional()
  @IsIn(MODOS)
  modo?: ModoActividad;

  @ApiPropertyOptional({ format: 'uuid', description: 'Filtra por lugar/POI.' })
  @IsOptional()
  @IsUUID()
  lugarId?: string;

  @ApiPropertyOptional({ example: 'sendero' })
  @IsOptional()
  @IsString()
  q?: string;
}
