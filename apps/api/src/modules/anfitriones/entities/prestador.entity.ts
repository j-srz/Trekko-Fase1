import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/** Tipo de prestador (`ck_prestador_tipo`, migración OLA-2-B1). */
export type TipoPrestador = 'persona' | 'empresa' | 'cooperativa';

/** Estado de un prestador (`ck_prestador_estado`). */
export type EstadoPrestador = 'activo' | 'suspendido';

/**
 * Entidad `prestador` (OLA-2-B1). Persona o empresa que ofrece servicios y
 * puede existir sin `negocio` (guías, tours). El DDL lo crea la migración
 * `PrestadorContacto`; aquí solo se mapea.
 */
@Entity({ name: 'prestador' })
export class Prestador {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'usuario_id', type: 'uuid', nullable: true })
  usuarioId!: string | null;

  @Column({ type: 'text' })
  tipo!: TipoPrestador;

  @Column({ type: 'text' })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ type: 'text', nullable: true })
  telefono!: string | null;

  @Column({ type: 'text', nullable: true })
  whatsapp!: string | null;

  @Column({ name: 'correo_contacto', type: 'text', nullable: true })
  correoContacto!: string | null;

  @Column({ name: 'sitio_web', type: 'text', nullable: true })
  sitioWeb!: string | null;

  @Column({ type: 'text', nullable: true })
  instagram!: string | null;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  idiomas!: string[];

  @Column({ type: 'boolean', default: false })
  verificado!: boolean;

  @Column({ type: 'text', default: 'activo' })
  estado!: EstadoPrestador;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn!: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn!: Date;
}
