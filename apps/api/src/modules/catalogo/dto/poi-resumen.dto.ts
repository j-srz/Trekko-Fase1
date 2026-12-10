import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  CategoriaRef,
  EnlacesPoi,
  MetaPaginacion,
  PoiDelta,
  Horario,
  PoiResumen,
  PuntoGeo,
} from '@trekko/contracts';

export class PuntoGeoDto implements PuntoGeo {
  @ApiProperty({ example: 21.8798228 })
  lat!: number;

  @ApiProperty({ example: -102.2960467 })
  lng!: number;
}

export class CategoriaRefDto implements CategoriaRef {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'restaurante' })
  slug!: string;

  @ApiProperty({ example: 'Restaurantes' })
  nombre!: string;
}

export class EnlacesPoiDto implements EnlacesPoi {
  @ApiPropertyOptional({
    description: 'Enlace wa.me construido desde el WhatsApp E.164.',
    example: 'https://wa.me/520000000000',
  })
  whatsapp?: string;

  @ApiPropertyOptional({
    description: 'Enlace tel: construido desde el teléfono E.164.',
    example: 'tel:+520000000000',
  })
  llamada?: string;
}

/** Elemento de E-08 y base de E-09. */
export class PoiResumenDto implements PoiResumen {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Jardín de San Marcos' })
  nombre!: string;

  @ApiProperty({ type: CategoriaRefDto })
  categoria!: CategoriaRefDto;

  @ApiProperty({ example: 1 })
  municipioId!: number;

  @ApiProperty({ example: 1, description: 'Destino turístico (OLA-1).' })
  destinoId!: number;

  @ApiProperty({ type: PuntoGeoDto })
  ubicacion!: PuntoGeoDto;

  @ApiProperty({ example: 250 })
  costoPromedio!: number;

  @ApiPropertyOptional({
    description: 'Solo en búsquedas por cercanía, en metros enteros.',
    example: 812,
  })
  distanciaM?: number;

  @ApiProperty({
    type: Boolean,
    nullable: true,
    description: 'null cuando el horario del POI es desconocido.',
  })
  abiertoAhora!: boolean | null;

  @ApiProperty({ example: false })
  destacado!: boolean;

  @ApiProperty({
    example: false,
    description: 'true = dato sintético/de demostración (OLA-1).',
  })
  esEjemplo!: boolean;

  @ApiProperty({ type: Number, nullable: true, example: null })
  puntuacionVisible!: number | null;

  @ApiProperty({ example: 0 })
  numResenas!: number;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Primera foto almacenada del POI; null si no tiene portada.',
  })
  imagenUrl?: string | null;

  @ApiProperty({ type: EnlacesPoiDto })
  enlaces!: EnlacesPoiDto;
}

/** Elemento de E-10 (`GET /pois?actualizadoDesde=…`). */
export class PoiDeltaDto extends PoiResumenDto implements PoiDelta {
  @ApiProperty({ description: 'false = baja lógica; bórralo de la caché.' })
  activo!: boolean;

  @ApiProperty({
    format: 'date-time',
    description: 'Marca `updated_at` para avanzar la sincronización.',
  })
  actualizadoEn!: string;

  @ApiPropertyOptional({
    type: Object,
    nullable: true,
    description: 'Horario semanal para generación local; ausente en servidores anteriores.',
  })
  horario?: Horario | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'Duración de visita en minutos para generación local.',
  })
  duracionVisitaMin?: number | null;
}

export class MetaPaginacionDto implements MetaPaginacion {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 12 })
  total!: number;
}

export class RespuestaPoiResumenDto {
  @ApiProperty({ type: [PoiResumenDto] })
  data!: PoiResumenDto[];

  @ApiProperty({ type: MetaPaginacionDto })
  meta!: MetaPaginacionDto;
}

export class RespuestaPoiDeltaDto {
  @ApiProperty({ type: [PoiDeltaDto] })
  data!: PoiDeltaDto[];

  @ApiProperty({ type: MetaPaginacionDto })
  meta!: MetaPaginacionDto;
}
