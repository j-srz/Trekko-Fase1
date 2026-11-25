import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ItinerarioPropuestaDto } from './guardar-itinerario.dto';
import { MetaPaginacionDto } from './ruta.dto';

/** 200/201 de E-12/E-13/E-19 (CONTRATO_API_REST §4.3). */
export class ItinerarioGuardadoDto extends ItinerarioPropuestaDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional()
  titulo?: string;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  origenRutaId?: string;
}

export class ItinerarioPaginaDto {
  @ApiProperty({ type: [ItinerarioGuardadoDto] })
  data!: ItinerarioGuardadoDto[];

  @ApiProperty({ type: MetaPaginacionDto })
  meta!: MetaPaginacionDto;
}
