import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

/** POST /auth/login (CONTRATO_API_REST §4.1). */
export class LoginDto {
  @ApiProperty({ format: 'email', example: 'ana@example.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  correo!: string;

  // No se valida 8–72 aquí: un fallo siempre debe ser 401 genérico, no 400.
  @ApiProperty({ example: 'secreto-seguro' })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(256)
  password!: string;
}
