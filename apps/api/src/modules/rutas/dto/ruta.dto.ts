import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoRuta, TipoRuta } from '@trekko/contracts';

export class RutaParadaDto {
  @ApiProperty({ format: 'uuid' })
  poiId!: string;

  @ApiProperty({ example: 1 })
  orden!: number;

  @ApiProperty({ example: 45 })
  duracionVisitaMin!: number;

  @ApiProperty({ example: 'Plaza de la Patria' })
  nombre!: string;

  @ApiProperty({ example: 'atractivo' })
  categoriaSlug!: string;

  @ApiProperty({ example: 0 })
  costoPromedio!: number;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Trazo del traslado desde la parada anterior (perfil auto).',
  })
  polyline?: string | null;
}

export class AutorRutaDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  nombre!: string;
}

/** Ruta de E-15…E-18 (CONTRATO_API_REST §4.4). */
export class RutaDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: TipoRuta })
  tipo!: TipoRuta;

  @ApiProperty({ enum: EstadoRuta })
  estado!: EstadoRuta;

  @ApiProperty()
  titulo!: string;

  @ApiPropertyOptional()
  descripcion?: string;

  @ApiProperty({ example: 1 })
  municipioId!: number;

  @ApiProperty({ type: AutorRutaDto })
  autor!: AutorRutaDto;

  @ApiProperty({ example: 813.33 })
  costoEstimado!: number;

  @ApiProperty({ example: 199 })
  duracionMin!: number;

  @ApiProperty({ example: 0 })
  usos!: number;

  @ApiProperty({ type: [RutaParadaDto] })
  paradas!: RutaParadaDto[];

  @ApiPropertyOptional({ format: 'date-time' })
  publicadaEn?: string;
}

export class MetaPaginacionDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  total!: number;
}

export class RutaPaginaDto {
  @ApiProperty({ type: [RutaDto] })
  data!: RutaDto[];

  @ApiProperty({ type: MetaPaginacionDto })
  meta!: MetaPaginacionDto;
}
