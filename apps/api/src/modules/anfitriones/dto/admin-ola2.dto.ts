import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import type { EstadoPrestador } from '@trekko/contracts';

const ESTADOS_PRESTADOR: EstadoPrestador[] = ['activo', 'suspendido'];
const TIPOS_FICHA = ['lugar', 'evento', 'actividad', 'servicio'] as const;
const ESTADOS_FICHA = [
  'borrador',
  'en_revision',
  'publicado',
  'oculto',
] as const;
const ESTADOS_APORTE = ['pendiente', 'aprobado', 'rechazado'] as const;

class PaginacionAdminDto {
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

/** GET /admin/prestadores. */
export class AdminPrestadoresQueryDto extends PaginacionAdminDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: ESTADOS_PRESTADOR })
  @IsOptional()
  @IsIn(ESTADOS_PRESTADOR)
  estado?: EstadoPrestador;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  verificado?: boolean;
}

/** GET /admin/fichas. */
export class AdminFichasQueryDto extends PaginacionAdminDto {
  @ApiPropertyOptional({ enum: TIPOS_FICHA })
  @IsOptional()
  @IsIn(TIPOS_FICHA)
  tipo?: (typeof TIPOS_FICHA)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  esEjemplo?: boolean;

  @ApiPropertyOptional({ enum: ESTADOS_FICHA })
  @IsOptional()
  @IsIn(ESTADOS_FICHA)
  estado?: (typeof ESTADOS_FICHA)[number];
}

/** GET /admin/aportes. */
export class AdminAportesQueryDto extends PaginacionAdminDto {
  @ApiPropertyOptional({ enum: ESTADOS_APORTE })
  @IsOptional()
  @IsIn(ESTADOS_APORTE)
  estado?: (typeof ESTADOS_APORTE)[number];

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsString()
  fichaId?: string;
}
