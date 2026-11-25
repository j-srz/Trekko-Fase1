import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { TipoRuta } from '@trekko/contracts';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';

/** Filtros de GET /rutas (E-15). */
export class RutasQueryDto extends PaginacionDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  municipioId?: number;

  @ApiPropertyOptional({ enum: TipoRuta })
  @IsOptional()
  @IsEnum(TipoRuta)
  tipo?: TipoRuta;
}
