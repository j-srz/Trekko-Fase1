import { database } from '../database';
import { MetaSync } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

/**
 * Marcas de sincronización (p. ej. `pois_actualizado_desde`). Almacén
 * clave/valor sobre `meta_sync`. Archivo extra al listado de FRONT-02 §3
 * (registrado en DECISIONES F0202-05).
 */
export class MetaSyncRepo {
  private get coleccion() {
    return database.get<MetaSync>(NOMBRES_TABLAS.metaSync);
  }

  async obtener(clave: string): Promise<string | null> {
    const meta = await this.coleccion.find(clave).catch(() => null);
    return meta?.valor ?? null;
  }

  async guardar(clave: string, valor: string): Promise<void> {
    const existente = await this.coleccion.find(clave).catch(() => null);
    await database.write(async () => {
      if (existente) {
        await existente.update((m) => {
          m.valor = valor;
        });
      } else {
        await this.coleccion.create((m) => {
          m._raw.id = clave;
          m.valor = valor;
        });
      }
    });
  }
}
