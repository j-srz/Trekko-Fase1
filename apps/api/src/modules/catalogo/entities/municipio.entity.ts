import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Entidad `municipio` (DB-02). `centroide` es `geometry(Point,4326)`; las
 * consultas de este módulo proyectan lat/lng con `ST_Y`/`ST_X` en el
 * repository. No se escribe desde BACK-03.
 */
@Entity({ name: 'municipio' })
export class Municipio {
  @PrimaryGeneratedColumn({ type: 'smallint' })
  id!: number;

  @Column({ type: 'text', unique: true })
  clave!: string;

  @Column({ type: 'text' })
  nombre!: string;

  @Column({ name: 'es_pueblo_magico', type: 'boolean', default: false })
  esPuebloMagico!: boolean;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Point',
    srid: 4326,
  })
  centroide!: string;
}
