import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

/** PATCH /perfil: por ahora solo el nombre visible. */
export class ActualizarPerfilDto {
  @ApiProperty({ minLength: 2, maxLength: 80, example: 'Ana Pérez' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 80)
  nombre!: string;
}
