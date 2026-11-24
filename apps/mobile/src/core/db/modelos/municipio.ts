import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

/**
 * Municipio en caché local. El `id` de WatermelonDB es `String(id_servidor)`
 * (la PK local siempre es string); el id numérico se recupera con `idNumerico`.
 */
export class Municipio extends Model {
  static override table = 'municipios';

  @text('clave') clave!: string;
  @text('nombre') nombre!: string;
  @field('es_pueblo_magico') esPuebloMagico!: boolean;
  @field('centroide_lat') centroideLat!: number;
  @field('centroide_lng') centroideLng!: number;

  get idNumerico(): number {
    return Number(this.id);
  }
}
