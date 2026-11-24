import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsString,
  Length,
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

/** Mínimo y máximo de bytes UTF-8: bcrypt corta en 72 (BACK-02 t3). */
export const PASSWORD_MIN_BYTES = 8;
export const PASSWORD_MAX_BYTES = 72;

/** Valida la contraseña por BYTES, no por caracteres (ñ/emoji cuentan doble). */
export function cumpleLongitudPasswordEnBytes(valor: unknown): boolean {
  if (typeof valor !== 'string') {
    return false;
  }

  const bytes = Buffer.byteLength(valor, 'utf8');
  return bytes >= PASSWORD_MIN_BYTES && bytes <= PASSWORD_MAX_BYTES;
}

@ValidatorConstraint({ name: 'passwordEnBytes', async: false })
export class PasswordEnBytesConstraint implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    return cumpleLongitudPasswordEnBytes(valor);
  }

  defaultMessage(): string {
    return `password debe tener entre ${PASSWORD_MIN_BYTES} y ${PASSWORD_MAX_BYTES} bytes`;
  }
}

export function EsPasswordEnBytes(
  opciones?: ValidationOptions,
): PropertyDecorator {
  return (objeto: object, propiedad: string | symbol) => {
    registerDecorator({
      target: objeto.constructor,
      propertyName: propiedad.toString(),
      options: opciones,
      validator: PasswordEnBytesConstraint,
    });
  };
}

/** POST /auth/register (CONTRATO_API_REST §4.1). */
export class RegisterDto {
  @ApiProperty({ minLength: 2, maxLength: 80, example: 'Ana Pérez' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 80)
  nombre!: string;

  @ApiProperty({ format: 'email', example: 'ana@example.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  correo!: string;

  @ApiProperty({
    minLength: PASSWORD_MIN_BYTES,
    maxLength: PASSWORD_MAX_BYTES,
    description: 'Longitud medida en bytes UTF-8.',
    example: 'secreto-seguro',
  })
  @IsString()
  @EsPasswordEnBytes()
  password!: string;

  @ApiProperty({
    example: true,
    description: 'Debe ser exactamente true (aviso de privacidad).',
  })
  @IsBoolean()
  @Equals(true, { message: 'aceptaAviso debe ser true' })
  aceptaAviso!: boolean;
}
