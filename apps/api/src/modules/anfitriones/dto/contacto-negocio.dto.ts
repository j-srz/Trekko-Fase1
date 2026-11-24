import { ApiPropertyOptional } from '@nestjs/swagger';
import { PATRON_TELEFONO_E164 } from '@trekko/contracts';
import { IsOptional, IsString, Matches } from 'class-validator';

/** Contacto de un negocio (A-01/E-21). */
export class ContactoNegocioDto {
  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @IsString()
  @Matches(PATRON_TELEFONO_E164, {
    message: 'telefono debe tener formato E.164 (p. ej. +524491234567)',
  })
  telefono?: string;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @IsString()
  @Matches(PATRON_TELEFONO_E164, {
    message: 'whatsapp debe tener formato E.164 (p. ej. +524491234567)',
  })
  whatsapp?: string;
}
