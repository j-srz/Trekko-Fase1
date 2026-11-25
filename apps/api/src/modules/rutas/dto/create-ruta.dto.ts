import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from 'class-validator';

/** Valida orden consecutivo desde 1 y `poiId` sin repetir. */
@ValidatorConstraint({ name: 'ordenParadasConsecutivo', async: false })
export class OrdenParadasConstraint implements ValidatorConstraintInterface {
  validate(paradas: ParadaRutaDto[]): boolean {
    if (!Array.isArray(paradas)) {
      return true;
    }
    const ordenes = paradas
      .map((parada) => parada.orden)
      .sort((a, b) => a - b);
    const consecutivo = ordenes.every((orden, indice) => orden === indice + 1);
    const sinRepetir =
      new Set(paradas.map((parada) => parada.poiId)).size === paradas.length;
    return consecutivo && sinRepetir;
  }

  defaultMessage(_args: ValidationArguments): string {
    return 'Las paradas deben tener orden consecutivo desde 1 y no repetir poiId.';
  }
}

/** Parada de POST /rutas y PATCH /rutas/:id. */
export class ParadaRutaDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  poiId!: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  orden!: number;

  @ApiProperty({ example: 45, minimum: 5, maximum: 480 })
  @IsInt()
  @Min(5)
  @Max(480)
  duracionVisitaMin!: number;
}

/** POST /rutas (E-16). */
export class CreateRutaDto {
  @ApiProperty({ example: 'Ruta del centro', minLength: 3, maxLength: 120 })
  @IsString()
  @Length(3, 120)
  titulo!: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  descripcion?: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  municipioId!: number;

  @ApiProperty({ type: [ParadaRutaDto], minItems: 2, maxItems: 15 })
  @ArrayMinSize(2)
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => ParadaRutaDto)
  @Validate(OrdenParadasConstraint)
  paradas!: ParadaRutaDto[];
}
