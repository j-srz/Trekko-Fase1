import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export interface AdminItinerario {
  id: string;
  titulo: string | null;
  propietario: { id: string; nombre: string; correo: string };
  fechaViaje: string;
  municipio: { id: number; nombre: string };
  costoTotalMxn: number;
  duracionTotalMin: number;
  dias: number;
  creadoEn: string;
}

export class AdminItinerarioDto implements AdminItinerario {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ nullable: true })
  titulo!: string | null;

  @ApiProperty()
  propietario!: { id: string; nombre: string; correo: string };

  @ApiProperty({ format: 'date' })
  fechaViaje!: string;

  @ApiProperty()
  municipio!: { id: number; nombre: string };

  @ApiProperty()
  costoTotalMxn!: number;

  @ApiProperty()
  duracionTotalMin!: number;

  @ApiProperty()
  dias!: number;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;
}
