import type { ContactoPoi, Horario } from '@trekko/contracts';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Entidad `poi` (DB-02). Todas las lecturas y escrituras de este módulo pasan
 * por SQL parametrizado en `repositories/`; la entidad solo fija el mapeo y
 * permite registrar la tabla en `TypeOrmModule.forFeature`.
 */
@Entity({ name: 'poi' })
export class Poi {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  @Column({ name: 'categoria_id', type: 'smallint' })
  categoriaId!: number;

  @Column({ name: 'municipio_id', type: 'smallint' })
  municipioId!: number;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Point',
    srid: 4326,
  })
  ubicacion!: string;

  @Column({ type: 'text', nullable: true })
  direccion!: string | null;

  @Column({
    name: 'costo_promedio',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  costoPromedio!: string;

  @Column({ name: 'duracion_visita_min', type: 'smallint', default: 60 })
  duracionVisitaMin!: number;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  horario!: Horario;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  contacto!: ContactoPoi;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  fotos!: string[];

  @Column({ name: 'negocio_id', type: 'uuid', nullable: true })
  negocioId!: string | null;

  @Column({ type: 'boolean', default: false })
  destacado!: boolean;

  @Column({ name: 'punto_seguro', type: 'boolean', default: false })
  puntoSeguro!: boolean;

  @Column({
    name: 'calificacion_promedio',
    type: 'numeric',
    precision: 3,
    scale: 2,
    default: 0,
  })
  calificacionPromedio!: string;

  @Column({ name: 'num_resenas', type: 'integer', default: 0 })
  numResenas!: number;

  @Column({
    name: 'puntuacion_visible',
    type: 'numeric',
    precision: 3,
    scale: 2,
    nullable: true,
  })
  puntuacionVisible!: string | null;

  @Column({ name: 'verificado_en_campo', type: 'boolean', default: false })
  verificadoEnCampo!: boolean;

  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  @Column({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  createdAt!: Date;

  @Column({
    name: 'updated_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  updatedAt!: Date;
}
