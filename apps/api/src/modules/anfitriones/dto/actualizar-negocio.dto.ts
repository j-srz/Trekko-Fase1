import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';
import { ContactoNegocioDto } from './contacto-negocio.dto';

/** PATCH /admin/negocios/:id (A-01); todos los campos son opcionales. */
export class ActualizarNegocioDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional()
  @IsString()
  @Length(2, 120)
  nombre?: string;

  @ApiPropertyOptional({ example: 'restaurante' })
  @IsOptional()
  @IsString()
  @Length(1, 60)
  categoriaSlug?: string;

  @ApiPropertyOptional({
    type: ContactoNegocioDto,
    description:
      'Reemplaza el contacto completo. Enviar {} borra teléfono y whatsapp.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactoNegocioDto)
  contacto?: ContactoNegocioDto;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  propietarioId?: string;
}
