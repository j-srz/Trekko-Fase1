import { ApiProperty } from '@nestjs/swagger';
import { AdminItinerarioDto } from './admin-itinerario.dto';

export class AdminItinerariosPaginaDto {
  @ApiProperty({ type: [AdminItinerarioDto] })
  data!: AdminItinerarioDto[];

  @ApiProperty({
    example: { page: 1, limit: 20, total: 130 },
  })
  meta!: { page: number; limit: number; total: number };
}
