import { EstadoSuscripcion, PlanSuscripcion } from '@trekko/contracts';
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/**
 * Entidad `suscripcion` (DB-02). El id lo genera el servicio antes de llamar a
 * la pasarela para usarlo como `external_reference` (decisión B0105-04).
 */
@Entity({ name: 'suscripcion' })
export class Suscripcion {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Column({ name: 'negocio_id', type: 'uuid' })
  negocioId!: string;

  @Column({
    type: 'enum',
    enum: PlanSuscripcion,
    enumName: 'plan_suscripcion',
    default: PlanSuscripcion.Gratuito,
  })
  plan!: PlanSuscripcion;

  @Column({
    type: 'enum',
    enum: EstadoSuscripcion,
    enumName: 'estado_suscripcion',
    default: EstadoSuscripcion.Pendiente,
  })
  estado!: EstadoSuscripcion;

  @Column({ name: 'vigencia_inicio', type: 'date', nullable: true })
  vigenciaInicio!: string | null;

  @Column({ name: 'vigencia_fin', type: 'date', nullable: true })
  vigenciaFin!: string | null;

  @Column({
    name: 'monto_mxn',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 200,
  })
  montoMxn!: string;

  @Column({ name: 'enlace_pago', type: 'text', nullable: true })
  enlacePago!: string | null;

  @Column({ name: 'referencia_pasarela', type: 'text', nullable: true })
  referenciaPasarela!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
