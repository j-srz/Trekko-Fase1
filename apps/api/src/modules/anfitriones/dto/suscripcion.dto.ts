import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoSuscripcion, PlanSuscripcion } from '@trekko/contracts';
import type { FilaSuscripcion } from '../repositories/suscripcion.repository';

/** Respuesta de A-03/A-04. */
export class SuscripcionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  negocioId!: string;

  @ApiProperty({ enum: PlanSuscripcion, example: PlanSuscripcion.Premium })
  plan!: PlanSuscripcion;

  @ApiProperty({
    enum: EstadoSuscripcion,
    example: EstadoSuscripcion.Pendiente,
  })
  estado!: EstadoSuscripcion;

  @ApiPropertyOptional({ example: '2026-11-24', nullable: true })
  vigenciaInicio!: string | null;

  @ApiPropertyOptional({ example: '2026-12-24', nullable: true })
  vigenciaFin!: string | null;

  @ApiProperty({ example: 200 })
  montoMxn!: number;

  @ApiPropertyOptional({ nullable: true })
  enlacePago!: string | null;

  @ApiPropertyOptional({ nullable: true })
  referenciaPasarela!: string | null;

  @ApiProperty({ example: '2026-11-24T18:00:00.000Z' })
  creadaEn!: string;

  static desde(fila: FilaSuscripcion): SuscripcionDto {
    const dto = new SuscripcionDto();
    dto.id = fila.id;
    dto.negocioId = fila.negocio_id;
    dto.plan = fila.plan;
    dto.estado = fila.estado;
    dto.vigenciaInicio = fila.vigencia_inicio;
    dto.vigenciaFin = fila.vigencia_fin;
    dto.montoMxn = Number(fila.monto_mxn);
    dto.enlacePago = fila.enlace_pago;
    dto.referenciaPasarela = fila.referencia_pasarela;
    dto.creadaEn = new Date(fila.created_at).toISOString();
    return dto;
  }
}
