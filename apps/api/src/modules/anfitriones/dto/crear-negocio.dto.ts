import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';
import { ContactoNegocioDto } from './contacto-negocio.dto';

/** POST /admin/negocios (A-01). */
export class CrearNegocioDto {
  @ApiProperty({ example: 'Café de la Plaza', minLength: 2, maxLength: 120 })
  @IsString()
  @Length(2, 120)
  nombre!: string;

  @ApiProperty({ example: 'restaurante' })
  @IsString()
  @Length(1, 60)
  categoriaSlug!: string;

  @ApiPropertyOptional({ type: ContactoNegocioDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactoNegocioDto)
  contacto?: ContactoNegocioDto;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Dueño del negocio. Si no tiene el rol anfitrion, se le otorga.',
  })
  @IsOptional()
  @IsUUID()
  propietarioId?: string;
}
