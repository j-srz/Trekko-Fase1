import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoCuenta } from '@trekko/contracts';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';

export class AdminUsuariosQueryDto extends PaginacionDto {
  @IsOptional()
  @IsEnum(EstadoCuenta)
  estado?: EstadoCuenta;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  q?: string;
}
