import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsISO8601,
  IsNotEmpty,
  IsObject,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import type { EstadoOperacionSync } from '@trekko/contracts';

/** Una operación offline del lote (CONTRATO_API_REST §4.5). */
export class OperacionSyncDto {
  @ApiProperty({
    format: 'uuid',
    description: 'UUID v4 generado por el cliente; clave de idempotencia.',
  })
  @IsUUID('4')
  opId!: string;

  @ApiProperty({ example: 'itinerario.guardar', maxLength: 60 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  tipo!: string;

  @ApiProperty({
    type: Object,
    description: 'Payload propio del tipo; cada handler lo valida.',
  })
  @IsObject()
  datos!: Record<string, unknown>;

  @ApiProperty({
    example: '2026-11-24T18:00:00.000Z',
    description:
      'ISO 8601 con la hora de negocio. Se rechaza si supera 5 min en el futuro.',
  })
  @IsISO8601()
  ocurridoEn!: string;
}

/** Cuerpo de `POST /sync`: 1–100 operaciones (tarea 1). */
export class SyncRequestDto {
  @ApiProperty({ type: [OperacionSyncDto], minItems: 1, maxItems: 100 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => OperacionSyncDto)
  operaciones!: OperacionSyncDto[];
}

/** Resultado por operación, en el mismo orden del request. */
export class ResultadoSyncDto {
  @ApiProperty({ format: 'uuid' })
  opId!: string;

  @ApiProperty({ enum: ['ok', 'duplicada', 'rechazada'] })
  estado!: EstadoOperacionSync;

  @ApiPropertyOptional({
    example: 'TIPO_DESCONOCIDO',
    description: 'Motivo estandarizado cuando `estado` es `rechazada`.',
  })
  motivo?: string;

  @ApiPropertyOptional({
    type: Object,
    description: 'Resultado original del handler (también en `duplicada`).',
  })
  resultado?: Record<string, unknown>;
}

/** 200 de `POST /sync` (E-20). */
export class RespuestaSyncDto {
  @ApiProperty({ type: [ResultadoSyncDto] })
  resultados!: ResultadoSyncDto[];
}
