import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsInt,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  Min,
  Validate,
  ValidateNested,
} from 'class-validator';
import {
  OrdenParadasConstraint,
  ParadaRutaDto,
} from './create-ruta.dto';

/** PATCH /rutas/:id (E-17): solo sobre borradores. */
export class ActualizarRutaDto {
  @ApiPropertyOptional({ minLength: 3, maxLength: 120 })
  @IsOptional()
  @IsString()
  @Length(3, 120)
  titulo?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descripcion?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  municipioId?: number;

  @ApiPropertyOptional({ type: [ParadaRutaDto], minItems: 2, maxItems: 15 })
  @IsOptional()
  @ArrayMinSize(2)
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => ParadaRutaDto)
  @Validate(OrdenParadasConstraint)
  paradas?: ParadaRutaDto[];
}
