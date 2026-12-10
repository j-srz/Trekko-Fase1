import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ContactoPoiAdmin, Horario, PoiAdmin } from '@trekko/contracts';
import type { FilaPoiAdmin } from '../repositories/poi.repository';

/** Respuesta de A-02. */
export class PoiAdminDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Mirador de la Sierra' })
  nombre!: string;

  @ApiPropertyOptional({ nullable: true })
  descripcion!: string | null;

  @ApiProperty({ example: { id: 1, slug: 'atractivo', nombre: 'Atractivo' } })
  categoria!: { id: number; slug: string; nombre: string };

  @ApiProperty({ example: 1 })
  municipioId!: number;

  @ApiProperty({ example: 1, description: 'Destino turístico (OLA-1).' })
  destinoId!: number;

  @ApiProperty({ example: { lat: 21.88, lng: -102.3 } })
  ubicacion!: { lat: number; lng: number };

  @ApiProperty({ example: 150 })
  costoPromedio!: number;

  @ApiProperty({ example: 90 })
  duracionVisitaMin!: number;

  @ApiProperty({ type: Object, description: 'Horario del contrato §4.2.' })
  horario!: Horario;

  @ApiProperty({ example: { telefono: '+524491234567' } })
  contacto!: ContactoPoiAdmin;

  @ApiPropertyOptional({ nullable: true })
  direccion!: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  negocioId!: string | null;

  @ApiProperty({ example: true })
  activo!: boolean;

  @ApiProperty({ example: false, description: 'true = dato de demostración.' })
  esEjemplo!: boolean;

  @ApiProperty({ example: '2026-11-24T18:00:00.000Z' })
  creadoEn!: string;

  @ApiProperty({ example: '2026-11-24T18:00:00.000Z' })
  actualizadoEn!: string;

  static desde(fila: FilaPoiAdmin): PoiAdmin {
    return {
      id: fila.id,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      categoria: {
        id: fila.categoria_id,
        slug: fila.categoria_slug,
        nombre: fila.categoria_nombre,
      },
      municipioId: fila.municipio_id,
      destinoId: fila.destino_id,
      ubicacion: { lat: Number(fila.lat), lng: Number(fila.lng) },
      costoPromedio: Number(fila.costo_promedio),
      duracionVisitaMin: fila.duracion_visita_min,
      horario: fila.horario,
      contacto: fila.contacto ?? {},
      direccion: fila.direccion,
      negocioId: fila.negocio_id,
      activo: fila.activo,
      esEjemplo: fila.es_ejemplo,
      creadoEn: new Date(fila.created_at).toISOString(),
      actualizadoEn: new Date(fila.updated_at).toISOString(),
    };
  }
}
