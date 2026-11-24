import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

/** Teléfonos E.164: `+` seguido de 8 a 15 dígitos (sin espacios). */
export const PATRON_E164 = /^\+[1-9]\d{7,14}$/;

/** Contacto de un negocio (A-01/E-21). */
export class ContactoNegocioDto {
  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @IsString()
  @Matches(PATRON_E164, {
    message: 'telefono debe tener formato E.164 (p. ej. +524491234567)',
  })
  telefono?: string;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @IsString()
  @Matches(PATRON_E164, {
    message: 'whatsapp debe tener formato E.164 (p. ej. +524491234567)',
  })
  whatsapp?: string;
}
