import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

/** POST /rutas/:id/derivar (E-53). */
export class DerivarRutaDto {
  @ApiPropertyOptional({
    example: 'Mi versión de la tarde en San José de Gracia',
    maxLength: 120,
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  titulo?: string;
}

/** Respuesta de E-53. */
export class RutaDerivadaDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  rutaOrigenId!: string;

  @ApiProperty({ example: 2 })
  version!: number;

  @ApiProperty({ example: true })
  esDerivada!: boolean;

  @ApiProperty({ example: 'Basada en la ruta "…" de …' })
  atribucion!: string;

  @ApiProperty()
  titulo!: string;

  @ApiProperty({ type: [Object] })
  paradas!: Array<{
    poiId: string;
    orden: number;
    duracionVisitaMin: number;
  }>;
}
