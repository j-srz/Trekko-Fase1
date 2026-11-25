import { EstadoRuta, TipoRuta } from '@trekko/contracts';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Entidad `ruta` (DB-04). Todo el SQL vive en `repositories/`. */
@Entity({ name: 'ruta' })
export class Ruta {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'autor_id', type: 'uuid' })
  autorId!: string;

  @Column({ type: 'enum', enum: TipoRuta, enumName: 'tipo_ruta' })
  tipo!: TipoRuta;

  @Column({ type: 'enum', enum: EstadoRuta, enumName: 'estado_ruta' })
  estado!: EstadoRuta;

  @Column({ type: 'varchar', length: 120 })
  titulo!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ name: 'municipio_id', type: 'smallint' })
  municipioId!: number;

  @Column({
    name: 'costo_estimado',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  costoEstimado!: string;

  @Column({ name: 'duracion_min', type: 'integer', default: 0 })
  duracionMin!: number;

  @Column({ type: 'integer', default: 0 })
  usos!: number;

  @Column({ type: 'integer', default: 0 })
  guardados!: number;

  @Column({ name: 'publicada_en', type: 'timestamptz', nullable: true })
  publicadaEn!: Date | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
