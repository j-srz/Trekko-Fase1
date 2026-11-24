import { Model } from '@nozbe/watermelondb';
import { text } from '@nozbe/watermelondb/decorators';

/** Categoría en caché local. `id` = `String(id_servidor)`. */
export class Categoria extends Model {
  static override table = 'categorias';

  @text('slug') slug!: string;
  @text('nombre') nombre!: string;
  @text('tipo_gasto') tipoGasto!: string;
  @text('icono') icono!: string | null;

  get idNumerico(): number {
    return Number(this.id);
  }
}
