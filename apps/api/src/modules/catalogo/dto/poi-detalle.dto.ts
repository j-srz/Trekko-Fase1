import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  ContactoPoi,
  Horario,
  NegocioRef,
  OrigenContactoPoi,
  PoiDetalle,
  RangoHorario,
  ResenaPublica,
} from '@trekko/contracts';
import { PoiResumenDto } from './poi-resumen.dto';

export class HorarioDto implements Horario {
  @ApiProperty({ type: 'array', items: { type: 'array', items: { type: 'string' } }, example: [['09:00', '18:00']] })
  lun!: RangoHorario[];

  @ApiProperty({ type: 'array', items: { type: 'array', items: { type: 'string' } }, example: [['09:00', '18:00']] })
  mar!: RangoHorario[];

  @ApiProperty({ type: 'array', items: { type: 'array', items: { type: 'string' } }, example: [['09:00', '18:00']] })
  mie!: RangoHorario[];

  @ApiProperty({ type: 'array', items: { type: 'array', items: { type: 'string' } }, example: [['09:00', '18:00']] })
  jue!: RangoHorario[];

  @ApiProperty({ type: 'array', items: { type: 'array', items: { type: 'string' } }, example: [['09:00', '19:00']] })
  vie!: RangoHorario[];

  @ApiProperty({ type: 'array', items: { type: 'array', items: { type: 'string' } }, example: [['09:00', '14:00']] })
  sab!: RangoHorario[];

  @ApiProperty({ type: 'array', items: { type: 'array', items: { type: 'string' } }, example: [] })
  dom!: RangoHorario[];

  @ApiPropertyOptional({
    description: 'Excepciones por fecha local YYYY-MM-DD; [] = cerrado.',
    type: 'object',
    additionalProperties: {
      type: 'array',
      items: { type: 'array', items: { type: 'string' } },
    },
  })
  excepciones?: Record<string, RangoHorario[]>;
}

export class ContactoPoiDto implements ContactoPoi {
  @ApiPropertyOptional({ example: '+520000000000' })
  telefono?: string;

  @ApiPropertyOptional({ example: '+520000000000' })
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'https://ejemplo.mx' })
  sitioWeb?: string;
}

export class NegocioRefDto implements NegocioRef {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Negocio de prueba' })
  nombre!: string;

  @ApiProperty({ example: false })
  verificado!: boolean;
}

/** F1: la forma completa de reseña llega en BACK-08 (B0101-13). */
export class ResenaPublicaDto implements ResenaPublica {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}

export class ResenasPoiDto {
  @ApiProperty({ example: 0 })
  total!: number;

  @ApiProperty({ type: [ResenaPublicaDto], example: [] })
  items!: ResenaPublicaDto[];
}

/** `GET /pois/:id` (E-09). */
export class PoiDetalleDto extends PoiResumenDto implements PoiDetalle {
  @ApiProperty({ example: 'Descripción del punto de interés.' })
  descripcion!: string;

  @ApiProperty({ example: 'Calle Demo 100, Centro' })
  direccion!: string;

  @ApiProperty({ type: HorarioDto })
  horario!: HorarioDto;

  @ApiProperty({ type: ContactoPoiDto })
  contacto!: ContactoPoiDto;

  @ApiProperty({
    enum: ['lugar', 'negocio'],
    nullable: true,
    description: 'Origen del contacto mostrado; null si no hay contacto.',
  })
  contactoOrigen!: OrigenContactoPoi | null;

  @ApiProperty({ type: [String], example: [] })
  fotos!: string[];

  @ApiProperty({ example: 90 })
  duracionVisitaMin!: number;

  @ApiProperty({ example: false })
  puntoSeguro!: boolean;

  @ApiProperty({ type: NegocioRefDto, nullable: true })
  negocio!: NegocioRefDto | null;

  @ApiProperty({ type: ResenasPoiDto })
  resenas!: ResenasPoiDto;
}
