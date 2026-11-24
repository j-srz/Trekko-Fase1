import { ApiProperty } from '@nestjs/swagger';
import type {
  CategoriaPublica,
  MunicipioPublico,
  TipoGastoCategoria,
} from '@trekko/contracts';
import { PuntoGeoDto } from './poi-resumen.dto';

/** `GET /categorias` (E-11). */
export class CategoriaPublicaDto implements CategoriaPublica {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'restaurante' })
  slug!: string;

  @ApiProperty({ example: 'Restaurantes' })
  nombre!: string;

  @ApiProperty({
    enum: ['comida', 'hospedaje', 'acceso', 'compra', 'actividad', 'otro'],
    example: 'comida',
  })
  tipoGasto!: TipoGastoCategoria;

  @ApiProperty({ type: String, nullable: true, example: null })
  icono!: string | null;
}

/** `GET /municipios` (E-11). */
export class MunicipioPublicoDto implements MunicipioPublico {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'aguascalientes' })
  clave!: string;

  @ApiProperty({ example: 'Aguascalientes' })
  nombre!: string;

  @ApiProperty({ example: true })
  esPuebloMagico!: boolean;

  @ApiProperty({ type: PuntoGeoDto })
  centroide!: PuntoGeoDto;
}
