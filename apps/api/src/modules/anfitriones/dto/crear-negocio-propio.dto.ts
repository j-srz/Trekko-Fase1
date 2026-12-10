import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsString, Length, ValidateNested } from 'class-validator';
import { ContactoNegocioDto } from './contacto-negocio.dto';

/** POST /negocios (E-48): alta del negocio del prestador autenticado. */
export class CrearNegocioPropioDto {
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
}
