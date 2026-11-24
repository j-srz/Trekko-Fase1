import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import { ContactoNegocioDto } from './contacto-negocio.dto';

/**
 * PATCH /negocios/:id (E-21): el dueño solo puede cambiar nombre y contacto.
 * Categoría y propietario quedan reservados al panel interno (A-01).
 */
export class ActualizarNegocioPropioDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional()
  @IsString()
  @Length(2, 120)
  nombre?: string;

  @ApiPropertyOptional({
    type: ContactoNegocioDto,
    description: 'Reemplaza el contacto completo.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactoNegocioDto)
  contacto?: ContactoNegocioDto;
}
