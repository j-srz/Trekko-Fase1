import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import type {
  Aporte,
  CheckIn,
  DuracionObservada,
  EstadoAporte,
  EstadoFavorito,
  EstadoFavoritoConsulta,
  FuenteDuracionObservada,
  Resena,
  ResenaFicha,
} from '@trekko/contracts';

export class PuntoGeoDto {
  @ApiProperty({ example: 21.88 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @ApiProperty({ example: -102.3 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

/** POST /check-ins. */
export class CrearCheckInDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  opId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  fichaId!: string;

  @ApiProperty({ example: 'gps' })
  @IsString()
  @Length(1, 60)
  metodo!: string;

  @ApiPropertyOptional({ type: PuntoGeoDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PuntoGeoDto)
  ubicacion?: PuntoGeoDto;

  @ApiPropertyOptional({ example: 15 })
  @IsOptional()
  @IsInt()
  @Min(0)
  precisionM?: number;

  @ApiPropertyOptional({ example: 40 })
  @IsOptional()
  @IsInt()
  @Min(0)
  distanciaM?: number;

  @ApiPropertyOptional({ example: 90 })
  @IsOptional()
  @IsInt()
  @Min(1)
  duracionMin?: number;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsString()
  fecha?: string;
}

export class CriterioResenaDto {
  @ApiProperty({ example: 'precio' })
  @IsString()
  @Length(1, 60)
  criterioSlug!: string;

  @ApiProperty({ example: 4, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  valor!: number;
}

/** POST /resenas. */
export class CrearResenaDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Idempotencia de reintentos offline (OLA-4).',
  })
  @IsOptional()
  @IsUUID()
  opId?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  fichaId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  checkInId?: string;

  @ApiProperty({ example: 4, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  calificacion!: number;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  texto?: string;

  @ApiProperty({ enum: ['verificada', 'semilla'] })
  @IsIn(['verificada', 'semilla'])
  origen!: 'verificada' | 'semilla';

  @ApiPropertyOptional({ type: [CriterioResenaDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CriterioResenaDto)
  criterios?: CriterioResenaDto[];
}

/** POST /aportes. */
export class CrearAporteDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Idempotencia de reintentos offline (OLA-4).',
  })
  @IsOptional()
  @IsUUID()
  opId?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  fichaId!: string;

  @ApiProperty({ example: 'duracion' })
  @IsString()
  @Length(1, 60)
  tipo!: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  texto?: string;

  @ApiPropertyOptional({ example: 95 })
  @IsOptional()
  @IsInt()
  @Min(1)
  duracionMin?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fotos?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  visitaVerificada?: boolean;
}

/** POST /admin/aportes/:id/moderar. */
export class ModerarAporteDto {
  @ApiProperty({ enum: ['aprobado', 'rechazado'] })
  @IsIn(['aprobado', 'rechazado'])
  estado!: Exclude<EstadoAporte, 'pendiente'>;
}

/** PATCH /admin/resenas/:id. */
export class ModerarResenaDto {
  @ApiProperty()
  @IsBoolean()
  oculta!: boolean;
}

export class AdminAportesQueryDto {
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

  @ApiPropertyOptional({ enum: ['pendiente', 'aprobado', 'rechazado'] })
  @IsOptional()
  @IsIn(['pendiente', 'aprobado', 'rechazado'])
  estado?: EstadoAporte;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  fichaId?: string;
}

// ---------------------------------------------------------------------------
// Respuestas
// ---------------------------------------------------------------------------

export class CheckInDto implements CheckIn {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  usuarioId!: string;

  @ApiProperty({ format: 'uuid' })
  fichaId!: string;

  @ApiProperty()
  metodo!: string;

  @ApiPropertyOptional({ type: PuntoGeoDto, nullable: true })
  ubicacion!: PuntoGeoDto | null;

  @ApiPropertyOptional({ nullable: true })
  precisionM!: number | null;

  @ApiPropertyOptional({ nullable: true })
  distanciaM!: number | null;

  @ApiPropertyOptional({ nullable: true })
  duracionMin!: number | null;

  @ApiProperty({ format: 'uuid' })
  opId!: string;

  @ApiProperty({ format: 'date-time' })
  fecha!: string;

  @ApiProperty()
  sincronizado!: boolean;
}

export class ResenaDto implements Resena {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  usuarioId!: string;

  @ApiProperty({ format: 'uuid' })
  fichaId!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  checkInId!: string | null;

  @ApiProperty({ minimum: 1, maximum: 5 })
  calificacion!: number;

  @ApiPropertyOptional({ nullable: true })
  texto!: string | null;

  @ApiProperty({ enum: ['verificada', 'semilla'] })
  origen!: 'verificada' | 'semilla';

  @ApiProperty()
  oculta!: boolean;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;
}

export class AporteDto implements Aporte {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  fichaId!: string;

  @ApiProperty({ format: 'uuid' })
  usuarioId!: string;

  @ApiProperty()
  tipo!: string;

  @ApiPropertyOptional({ nullable: true })
  texto!: string | null;

  @ApiPropertyOptional({ nullable: true })
  duracionMin!: number | null;

  @ApiProperty({ type: [String] })
  fotos!: string[];

  @ApiProperty({ enum: ['pendiente', 'aprobado', 'rechazado'] })
  estado!: EstadoAporte;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;
}

export class AportePaginaDto {
  @ApiProperty({ type: [AporteDto] })
  data!: AporteDto[];

  @ApiProperty({ type: Object })
  meta!: { page: number; limit: number; total: number };
}

export class FuenteDuracionObservadaDto implements FuenteDuracionObservada {
  @ApiProperty({
    enum: ['proveedor', 'categoria', 'check_in', 'aporte', 'modelo'],
  })
  fuente!: FuenteDuracionObservada['fuente'];

  @ApiPropertyOptional({ nullable: true })
  p50Min!: number | null;

  @ApiPropertyOptional({ nullable: true })
  p90Min!: number | null;

  @ApiProperty()
  n!: number;

  @ApiProperty({ format: 'date-time' })
  actualizadoEn!: string;
}

export class DuracionObservadaDto implements DuracionObservada {
  @ApiProperty({ format: 'uuid' })
  fichaId!: string;

  @ApiProperty({ type: Object })
  declaracion!: { duracionMin: number | null; duracionMax: number | null };

  @ApiProperty({ type: [FuenteDuracionObservadaDto] })
  fuentes!: FuenteDuracionObservadaDto[];
}

export class EstadoFavoritoDto implements EstadoFavorito {
  @ApiProperty({ format: 'uuid' })
  fichaId!: string;

  @ApiProperty()
  favorito!: boolean;
}

/** GET /fichas/:id/favorito */
export class EstadoFavoritoConsultaDto implements EstadoFavoritoConsulta {
  @ApiProperty()
  esFavorito!: boolean;
}

export class AutorResenaDto {
  @ApiProperty()
  nombre!: string;
}

/** GET /fichas/:id/resenas */
export class ResenaFichaDto implements ResenaFicha {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ minimum: 1, maximum: 5 })
  calificacion!: number;

  @ApiPropertyOptional({ nullable: true })
  texto!: string | null;

  @ApiProperty({ enum: ['verificada', 'semilla'] })
  origen!: 'verificada' | 'semilla';

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;

  @ApiProperty({ type: AutorResenaDto })
  autor!: AutorResenaDto;
}

export class ResenaFichaPaginaDto {
  @ApiProperty({ type: [ResenaFichaDto] })
  data!: ResenaFichaDto[];

  @ApiProperty({ type: Object })
  meta!: { page: number; limit: number; total: number };
}
