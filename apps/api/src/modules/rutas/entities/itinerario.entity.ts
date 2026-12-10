import type {
  AdvertenciaItinerario,
  DesgloseCostos,
  ItinerarioPropuesta,
} from '@trekko/contracts';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Entidad `itinerario` (DB-04).
 *
 * `parametros` guarda la `ItinerarioPropuesta` completa: el DDL no tiene
 * columnas para `sugerencias`, `dentroDePresupuesto`, `origen` ni
 * `datosActualizadosA` y BACK-04 no puede migrar (decisión BACK04-04).
 */
@Entity({ name: 'itinerario' })
export class Itinerario {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'usuario_id', type: 'uuid' })
  usuarioId!: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  titulo!: string | null;

  @Column({ name: 'municipio_id', type: 'smallint' })
  municipioId!: number;

  @Column({ name: 'fecha_viaje', type: 'date' })
  fechaViaje!: string;

  @Column({
    name: 'presupuesto_mxn',
    type: 'numeric',
    precision: 10,
    scale: 2,
  })
  presupuestoMxn!: string;

  @Column({ name: 'duracion_solicitada_min', type: 'integer' })
  duracionSolicitadaMin!: number;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  intereses!: string[];

  @Column({ type: 'jsonb' })
  parametros!: ItinerarioPropuesta;

  @Column({
    name: 'costo_total',
    type: 'numeric',
    precision: 10,
    scale: 2,
  })
  costoTotal!: string;

  @Column({ name: 'duracion_total_min', type: 'integer' })
  duracionTotalMin!: number;

  @Column({ type: 'jsonb' })
  desglose!: DesgloseCostos;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  advertencias!: AdvertenciaItinerario[];

  @Column({ name: 'origen_ruta_id', type: 'uuid', nullable: true })
  origenRutaId!: string | null;

  @Column({ name: 'destino_id', type: 'smallint', nullable: true })
  destinoId!: number | null;

  @Column({ type: 'smallint', nullable: true })
  personas!: number | null;

  @Column({ name: 'hora_inicio', type: 'time', nullable: true })
  horaInicio!: string | null;

  @Column({ name: 'modo_transporte', type: 'text', nullable: true })
  modoTransporte!: string | null;

  @Column({ type: 'text', nullable: true })
  origen!: string | null;

  @Column({ name: 'distancia_total_m', type: 'integer', nullable: true })
  distanciaTotalM!: number | null;

  @Column({ name: 'num_dias', type: 'smallint', nullable: true })
  numDias!: number | null;

  @Column({ name: 'generado_por', type: 'text', nullable: true })
  generadoPor!: string | null;

  @Column({ name: 'op_id', type: 'uuid', nullable: true })
  opId!: string | null;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
