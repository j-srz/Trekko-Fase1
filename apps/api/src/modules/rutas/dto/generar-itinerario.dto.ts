import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const PATRON_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** POST /itinerarios/generar (E-12), CONTRATO_API_REST §4.3. */
export class GenerarItinerarioDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  municipioId!: number;

  @ApiProperty({ example: '2026-11-28', description: 'YYYY-MM-DD, no anterior a hoy.' })
  @IsString()
  @Matches(PATRON_FECHA)
  fecha!: string;

  @ApiProperty({ example: 6, minimum: 1, maximum: 14 })
  @IsInt()
  @Min(1)
  @Max(14)
  duracionHoras!: number;

  @ApiProperty({ example: 1500, minimum: 0.01 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  presupuestoMxn!: number;

  @ApiProperty({ type: [String], example: ['restaurante', 'artesania'] })
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  intereses!: string[];

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  incluirHospedaje?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  permitirDividirDias?: boolean;

  @ApiPropertyOptional({ example: '09:00' })
  @IsOptional()
  @Matches(PATRON_HORA)
  horaInicio?: string;

  @ApiPropertyOptional({ enum: ['combinado', 'aire_libre', 'bajo_techo'] })
  @IsOptional()
  @IsIn(['combinado', 'aire_libre', 'bajo_techo'])
  ambiente?: 'combinado' | 'aire_libre' | 'bajo_techo';

  @ApiPropertyOptional({
    enum: ['auto', 'caminando', 'bicicleta'],
    description: 'Modo de Ola 3; gana sobre medioTransporte si llegan ambos.',
  })
  @IsOptional()
  @IsIn(['auto', 'caminando', 'bicicleta'])
  modoTransporte?: 'auto' | 'caminando' | 'bicicleta';

  @ApiPropertyOptional({
    enum: ['auto', 'publico', 'a_pie'],
    deprecated: true,
    description: 'Legacy; a_pie se mapea a caminando.',
  })
  @IsOptional()
  @IsIn(['auto', 'publico', 'a_pie'])
  medioTransporte?: 'auto' | 'publico' | 'a_pie';
}
