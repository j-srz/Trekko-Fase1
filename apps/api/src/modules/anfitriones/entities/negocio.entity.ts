import type { ContactoNegocio } from '@trekko/contracts';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Entidad `negocio` (DB-02). El DDL ya existe: aquí solo se mapea.
 * `propietario_id` puede ser NULL hasta que el equipo lo asigne (BACK-05) o
 * el negocio se reclame en Fase 2.
 */
@Entity({ name: 'negocio' })
export class Negocio {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'propietario_id', type: 'uuid', nullable: true })
  propietarioId!: string | null;

  @Column({ name: 'prestador_id', type: 'uuid', nullable: true })
  prestadorId!: string | null;

  @Column({ type: 'varchar', length: 120 })
  nombre!: string;

  @Column({ name: 'categoria_id', type: 'smallint' })
  categoriaId!: number;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  contacto!: ContactoNegocio;

  @Column({ type: 'boolean', default: false })
  verificado!: boolean;

  @Column({ name: 'creado_por', type: 'uuid', nullable: true })
  creadoPor!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
