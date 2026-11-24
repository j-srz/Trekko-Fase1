import type { TipoGastoCategoria } from '@trekko/contracts';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Entidad `categoria` (DB-02). Catálogo pequeño; solo lectura desde BACK-03. */
@Entity({ name: 'categoria' })
export class Categoria {
  @PrimaryGeneratedColumn({ type: 'smallint' })
  id!: number;

  @Column({ type: 'text', unique: true })
  slug!: string;

  @Column({ type: 'text' })
  nombre!: string;

  @Column({ name: 'tipo_gasto', type: 'text' })
  tipoGasto!: TipoGastoCategoria;

  @Column({ type: 'text', nullable: true })
  icono!: string | null;
}
