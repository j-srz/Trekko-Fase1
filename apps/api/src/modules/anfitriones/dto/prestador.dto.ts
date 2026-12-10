import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  PATRON_TELEFONO_E164,
  type ActualizarPrestadorPeticion,
  type CrearPrestadorPeticion,
  type EstadoPrestador,
  type PrestadorDetalle,
  type PrestadorPropio,
  type PrestadorPublico,
  type ServicioResumen,
  type TipoPrestador,
} from '@trekko/contracts';
import { ServicioResumenDto } from './ola2.dto';

const TIPOS: TipoPrestador[] = ['persona', 'empresa', 'cooperativa'];
const ESTADOS: EstadoPrestador[] = ['activo', 'suspendido'];

/** POST /prestadores */
export class CrearPrestadorDto implements CrearPrestadorPeticion {
  @ApiProperty({ enum: TIPOS, example: 'persona' })
  @IsIn(TIPOS)
  tipo!: TipoPrestador;

  @ApiProperty({ example: 'María González' })
  @IsString()
  @Length(1, 120)
  nombre!: string;

  @ApiPropertyOptional({ example: 'Guía local de San José de Gracia' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descripcion?: string;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164, { message: 'Debe ser E.164.' })
  telefono?: string;

  @ApiPropertyOptional({ example: '+524491234567' })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164, { message: 'Debe ser E.164.' })
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'contacto@ejemplo.mx' })
  @IsOptional()
  @IsEmail()
  correoContacto?: string;

  @ApiPropertyOptional({ example: 'https://ejemplo.mx' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sitioWeb?: string;

  @ApiPropertyOptional({ example: '@maria.guia' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  instagram?: string;

  @ApiPropertyOptional({ type: [String], example: ['es', 'en'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  idiomas?: string[];
}

/** PATCH /prestadores/mio */
export class ActualizarPrestadorDto implements ActualizarPrestadorPeticion {
  @ApiPropertyOptional({ enum: TIPOS })
  @IsOptional()
  @IsIn(TIPOS)
  tipo?: TipoPrestador;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 120)
  nombre?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descripcion?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164, { message: 'Debe ser E.164.' })
  telefono?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Matches(PATRON_TELEFONO_E164, { message: 'Debe ser E.164.' })
  whatsapp?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsEmail()
  correoContacto?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sitioWeb?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  instagram?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  idiomas?: string[];
}

/** PATCH /admin/prestadores/:id */
export class ActualizarPrestadorAdminDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  verificado?: boolean;

  @ApiPropertyOptional({ enum: ESTADOS })
  @IsOptional()
  @IsIn(ESTADOS)
  estado?: EstadoPrestador;
}

/** Respuesta pública E-56. */
export class PrestadorDto implements PrestadorPublico {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: TIPOS })
  tipo!: TipoPrestador;

  @ApiProperty()
  nombre!: string;

  @ApiPropertyOptional({ nullable: true })
  descripcion!: string | null;

  @ApiPropertyOptional({ nullable: true })
  telefono!: string | null;

  @ApiPropertyOptional({ nullable: true })
  whatsapp!: string | null;

  @ApiPropertyOptional({ nullable: true })
  correoContacto!: string | null;

  @ApiPropertyOptional({ nullable: true })
  sitioWeb!: string | null;

  @ApiPropertyOptional({ nullable: true })
  instagram!: string | null;

  @ApiProperty({ type: [String] })
  idiomas!: string[];

  @ApiProperty()
  verificado!: boolean;

  @ApiProperty({ enum: ESTADOS })
  estado!: EstadoPrestador;

  @ApiProperty({ format: 'date-time' })
  creadoEn!: string;

  @ApiProperty({ format: 'date-time' })
  actualizadoEn!: string;
}

/** Respuesta GET /prestadores/mio. */
export class PrestadorPropioDto extends PrestadorDto implements PrestadorPropio {
  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  usuarioId!: string | null;
}

/** Respuesta GET /prestadores/:id. */
export class PrestadorDetalleDto
  extends PrestadorDto
  implements PrestadorDetalle
{
  @ApiProperty({ type: [ServicioResumenDto] })
  servicios!: ServicioResumen[];
}

export class PrestadoresAdminPaginaDto {
  @ApiProperty({ type: [PrestadorPropioDto] })
  data!: PrestadorPropioDto[];

  @ApiProperty({
    type: Object,
    example: { page: 1, limit: 20, total: 1 },
  })
  meta!: { page: number; limit: number; total: number };
}
