import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const PATRON_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export class ParametrosItinerarioDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  municipioId!: number;

  @ApiProperty({ example: '2026-11-28' })
  @Matches(PATRON_FECHA)
  fecha!: string;

  @ApiProperty({ example: 6, minimum: 1, maximum: 14 })
  @IsNumber()
  @Min(1)
  @Max(14)
  duracionHoras!: number;

  @ApiProperty({ example: 1500, minimum: 0.01 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  presupuestoMxn!: number;

  @ApiProperty({ type: [String] })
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

  @ApiPropertyOptional({ enum: ['auto', 'publico', 'a_pie'], deprecated: true })
  @IsOptional()
  @IsIn(['auto', 'publico', 'a_pie'])
  medioTransporte?: 'auto' | 'publico' | 'a_pie';

  @ApiPropertyOptional({ enum: ['auto', 'caminando', 'bicicleta'] })
  @IsOptional()
  @IsIn(['auto', 'caminando', 'bicicleta'])
  modoTransporte?: 'auto' | 'caminando' | 'bicicleta';
}

export class TrasladoParadaDto {
  @ApiProperty({ example: 3.4 })
  @IsNumber()
  @Min(0)
  km!: number;

  @ApiProperty({ example: 6 })
  @IsInt()
  @Min(0)
  min!: number;

  @ApiProperty({ example: 17 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costoMxn!: number;

  @ApiPropertyOptional({ example: 3400, description: 'Distancia en metros.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  m?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  estimado?: boolean;

  @ApiPropertyOptional({ description: 'Trazo codificado del par.' })
  @IsOptional()
  @IsString()
  polyline?: string;
}

export class ParadaItinerarioDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  orden!: number;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  poiId!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(60)
  categoriaSlug!: string;

  @ApiProperty({ example: '09:00' })
  @Matches(PATRON_HORA)
  horaLlegada!: string;

  @ApiProperty({ example: 60, minimum: 1 })
  @IsInt()
  @Min(1)
  duracionVisitaMin!: number;

  @ApiProperty({ example: 0 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costoMxn!: number;

  @ApiPropertyOptional({ type: TrasladoParadaDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => TrasladoParadaDto)
  traslado!: TrasladoParadaDto | null;
}

export class DiaItinerarioDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  dia!: number;

  @ApiProperty({ example: '2026-11-28' })
  @Matches(PATRON_FECHA)
  fecha!: string;

  @ApiProperty({ type: [ParadaItinerarioDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParadaItinerarioDto)
  paradas!: ParadaItinerarioDto[];
}

export class DesgloseCostosDto {
  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  accesos!: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  comida!: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  compras!: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  hospedaje!: number;

  @ApiProperty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  traslados!: number;
}

export class AdvertenciaItinerarioDto {
  @ApiProperty({
    enum: [
      'PRESUPUESTO_EXCEDIDO',
      'DURACION_EXCEDIDA',
      'PRESUPUESTO_LIMITADO',
      'DURACION_LIMITADA',
      'SIN_CANDIDATOS',
      'POI_CERRADO_OMITIDO',
    ],
  })
  @IsIn([
    'PRESUPUESTO_EXCEDIDO',
    'DURACION_EXCEDIDA',
    'PRESUPUESTO_LIMITADO',
    'DURACION_LIMITADA',
    'SIN_CANDIDATOS',
    'POI_CERRADO_OMITIDO',
  ])
  codigo!:
    | 'PRESUPUESTO_EXCEDIDO'
    | 'DURACION_EXCEDIDA'
    | 'PRESUPUESTO_LIMITADO'
    | 'DURACION_LIMITADA'
    | 'SIN_CANDIDATOS'
    | 'POI_CERRADO_OMITIDO';

  @ApiProperty()
  @IsString()
  @MaxLength(500)
  mensaje!: string;
}

export class SugerenciaItinerarioDto {
  @ApiProperty({ enum: ['ALTERNATIVA_ECONOMICA', 'DIVIDIR_DOS_DIAS'] })
  @IsIn(['ALTERNATIVA_ECONOMICA', 'DIVIDIR_DOS_DIAS'])
  tipo!: 'ALTERNATIVA_ECONOMICA' | 'DIVIDIR_DOS_DIAS';

  @ApiProperty()
  @IsString()
  @MaxLength(500)
  mensaje!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  poiId?: string;
}

export class ItinerarioPropuestaDto {
  @ApiProperty({ type: ParametrosItinerarioDto })
  @ValidateNested()
  @Type(() => ParametrosItinerarioDto)
  parametros!: ParametrosItinerarioDto;

  @ApiProperty({ type: [DiaItinerarioDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DiaItinerarioDto)
  dias!: DiaItinerarioDto[];

  @ApiProperty({ example: 650 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costoTotalMxn!: number;

  @ApiProperty({ example: 330 })
  @IsInt()
  @Min(0)
  duracionTotalMin!: number;

  @ApiPropertyOptional({ example: 36000, description: 'Metros de traslado.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  distanciaTotalM?: number;

  @ApiProperty({ type: DesgloseCostosDto })
  @ValidateNested()
  @Type(() => DesgloseCostosDto)
  desglose!: DesgloseCostosDto;

  @ApiProperty()
  @IsBoolean()
  dentroDePresupuesto!: boolean;

  @ApiProperty({ type: [AdvertenciaItinerarioDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdvertenciaItinerarioDto)
  advertencias!: AdvertenciaItinerarioDto[];

  @ApiProperty({ type: [SugerenciaItinerarioDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SugerenciaItinerarioDto)
  sugerencias!: SugerenciaItinerarioDto[];

  @ApiProperty({ enum: ['servidor', 'local'] })
  @IsIn(['servidor', 'local'])
  origen!: 'servidor' | 'local';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  datosActualizadosA?: string;
}

/** POST /itinerarios (E-13): guardado idempotente por `opId`. */
export class GuardarItinerarioDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  opId!: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  titulo?: string;

  @ApiProperty({ type: ItinerarioPropuestaDto })
  @ValidateNested()
  @Type(() => ItinerarioPropuestaDto)
  propuesta!: ItinerarioPropuestaDto;
}
