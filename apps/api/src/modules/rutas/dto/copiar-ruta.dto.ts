import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const PATRON_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** POST /rutas/:id/copiar (E-19). Crea un itinerario desde una ruta. */
export class CopiarRutaDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  opId!: string;

  @ApiProperty({ example: '2026-11-28' })
  @Matches(PATRON_FECHA)
  fecha!: string;

  @ApiPropertyOptional({ example: '09:00' })
  @IsOptional()
  @Matches(PATRON_HORA)
  horaInicio?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  titulo?: string;
}
