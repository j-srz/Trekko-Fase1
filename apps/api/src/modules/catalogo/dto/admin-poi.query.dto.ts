import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';

export class AdminPoiQueryDto extends PaginacionDto {
  @IsOptional()
  @IsIn(['true', 'false'])
  activo?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  esEjemplo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  destinoId?: number;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  q?: string;
}
