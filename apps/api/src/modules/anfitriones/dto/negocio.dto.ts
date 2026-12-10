import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  CategoriaPublica,
  EstadoSuscripcion,
  PlanSuscripcion,
} from '@trekko/contracts';
import type { FilaNegocio } from '../repositories/negocio.repository';
import { ContactoNegocioDto } from './contacto-negocio.dto';

/** Forma pública de un negocio en el panel interno (A-01). */
export class NegocioDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Café de la Plaza' })
  nombre!: string;

  @ApiProperty({
    example: { id: 1, slug: 'restaurante', nombre: 'Restaurante' },
  })
  categoria!: { id: number; slug: string; nombre: string };

  @ApiProperty({ type: ContactoNegocioDto })
  contacto!: ContactoNegocioDto;

  @ApiProperty({ example: false })
  verificado!: boolean;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  propietarioId!: string | null;

  @ApiProperty({ example: '2026-11-24T18:00:00.000Z' })
  creadoEn!: string;

  @ApiProperty({ example: '2026-11-24T18:00:00.000Z' })
  actualizadoEn!: string;

  static desde(fila: FilaNegocio, categoria: CategoriaPublica): NegocioDto {
    const dto = new NegocioDto();
    dto.id = fila.id;
    dto.nombre = fila.nombre;
    dto.categoria = {
      id: categoria.id,
      slug: categoria.slug,
      nombre: categoria.nombre,
    };
    dto.contacto = fila.contacto;
    dto.verificado = fila.verificado;
    dto.propietarioId = fila.propietario_id;
    dto.creadoEn = new Date(fila.created_at).toISOString();
    dto.actualizadoEn = new Date(fila.updated_at).toISOString();
    return dto;
  }
}

/** Resumen de suscripción para `GET /negocios/mio`. */
export class SuscripcionResumenDto {
  @ApiProperty({ enum: ['gratuito', 'premium'] })
  plan!: PlanSuscripcion;

  @ApiProperty({ enum: ['pendiente', 'activa', 'vencida', 'cancelada'] })
  estado!: EstadoSuscripcion;

  @ApiPropertyOptional({ nullable: true, example: '2026-12-01' })
  vigenciaInicio!: string | null;

  @ApiPropertyOptional({ nullable: true, example: '2027-01-01' })
  vigenciaFin!: string | null;
}

/** Negocio propio con su suscripción resumida (`GET /negocios/mio`). */
export class NegocioPropioDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Café de la Plaza' })
  nombre!: string;

  @ApiProperty({
    example: { id: 1, slug: 'restaurante', nombre: 'Restaurante' },
  })
  categoria!: { id: number; slug: string; nombre: string };

  @ApiProperty({ type: ContactoNegocioDto })
  contacto!: ContactoNegocioDto;

  @ApiProperty({ example: false })
  verificado!: boolean;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  propietarioId!: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  prestadorId!: string | null;

  @ApiPropertyOptional({ type: SuscripcionResumenDto, nullable: true })
  suscripcion!: SuscripcionResumenDto | null;

  @ApiProperty({ example: '2026-11-24T18:00:00.000Z' })
  creadoEn!: string;

  @ApiProperty({ example: '2026-11-24T18:00:00.000Z' })
  actualizadoEn!: string;
}
