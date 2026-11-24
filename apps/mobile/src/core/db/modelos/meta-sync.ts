import { Model } from '@nozbe/watermelondb';
import { text } from '@nozbe/watermelondb/decorators';

/**
 * Marca de sync por clave (p. ej. `pois_actualizado_desde`). El `id` local es
 * la propia clave.
 */
export class MetaSync extends Model {
  static override table = 'meta_sync';

  @text('valor') valor!: string;
}
