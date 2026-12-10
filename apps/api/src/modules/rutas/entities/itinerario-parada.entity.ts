import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Entidad `itinerario_parada` (DB-04). La propuesta también vive en jsonb. */
@Entity({ name: 'itinerario_parada' })
export class ItinerarioParada {
  @PrimaryColumn({ name: 'itinerario_id', type: 'uuid' })
  itinerarioId!: string;

  @PrimaryColumn({ type: 'smallint', default: 1 })
  dia!: number;

  @PrimaryColumn({ type: 'smallint' })
  orden!: number;

  @Column({ name: 'poi_id', type: 'uuid' })
  poiId!: string;

  @Column({ name: 'hora_llegada', type: 'time' })
  horaLlegada!: string;

  @Column({ name: 'duracion_visita_min', type: 'smallint' })
  duracionVisitaMin!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, default: 0 })
  costo!: string;

  @Column({
    name: 'traslado_km',
    type: 'numeric',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  trasladoKm!: string | null;

  @Column({ name: 'traslado_min', type: 'smallint', nullable: true })
  trasladoMin!: number | null;

  @Column({
    name: 'traslado_costo',
    type: 'numeric',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  trasladoCosto!: string | null;

  @Column({ name: 'traslado_m', type: 'integer', nullable: true })
  trasladoM!: number | null;

  @Column({ name: 'traslado_polyline', type: 'text', nullable: true })
  trasladoPolyline!: string | null;

  @Column({ type: 'time', nullable: true })
  salida!: string | null;

  @Column({ type: 'text', nullable: true })
  nota!: string | null;
}
