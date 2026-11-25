import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Entidad `ruta_poi` (DB-04): composición de una ruta. */
@Entity({ name: 'ruta_poi' })
export class RutaPoi {
  @PrimaryColumn({ name: 'ruta_id', type: 'uuid' })
  rutaId!: string;

  @PrimaryColumn({ name: 'poi_id', type: 'uuid' })
  poiId!: string;

  @Column({ type: 'smallint' })
  orden!: number;

  @Column({ name: 'duracion_visita_min', type: 'smallint' })
  duracionVisitaMin!: number;
}
