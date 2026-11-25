import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { database } from '../database';
import { Categoria, Municipio } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

/**
 * Acceso local a municipios y categorías (FRONT-02 tarea 5). `GET /categorias`
 * y `GET /municipios` devuelven la lista completa, así que se reemplaza todo.
 */
export class CatalogoLocalRepo {
  private get coleccionCategorias() {
    return database.get<Categoria>(NOMBRES_TABLAS.categorias);
  }

  private get coleccionMunicipios() {
    return database.get<Municipio>(NOMBRES_TABLAS.municipios);
  }

  async reemplazarCategorias(categorias: CategoriaPublica[]): Promise<void> {
    const existentes = await this.coleccionCategorias.query().fetch();
    await database.write(async () => {
      await database.batch(
        ...existentes.map((c) => c.prepareDestroyPermanently()),
        ...categorias.map((c) =>
          this.coleccionCategorias.prepareCreate((m) => {
            m._raw.id = String(c.id);
            m.slug = c.slug;
            m.nombre = c.nombre;
            m.tipoGasto = c.tipoGasto;
            m.icono = c.icono;
          }),
        ),
      );
    });
  }

  async reemplazarMunicipios(municipios: MunicipioPublico[]): Promise<void> {
    const existentes = await this.coleccionMunicipios.query().fetch();
    await database.write(async () => {
      await database.batch(
        ...existentes.map((m) => m.prepareDestroyPermanently()),
        ...municipios.map((m) =>
          this.coleccionMunicipios.prepareCreate((reg) => {
            reg._raw.id = String(m.id);
            reg.clave = m.clave;
            reg.nombre = m.nombre;
            reg.esPuebloMagico = m.esPuebloMagico;
            reg.centroideLat = m.centroide.lat;
            reg.centroideLng = m.centroide.lng;
          }),
        ),
      );
    });
  }

  async obtenerCategorias(): Promise<CategoriaPublica[]> {
    const categorias = await this.coleccionCategorias.query().fetch();
    return categorias.map((c) => ({
      id: c.idNumerico,
      slug: c.slug,
      nombre: c.nombre,
      tipoGasto: c.tipoGasto as CategoriaPublica['tipoGasto'],
      icono: c.icono,
    }));
  }

  async obtenerMunicipios(): Promise<MunicipioPublico[]> {
    const municipios = await this.coleccionMunicipios.query().fetch();
    return municipios.map((m) => ({
      id: m.idNumerico,
      clave: m.clave,
      nombre: m.nombre,
      esPuebloMagico: m.esPuebloMagico,
      centroide: { lat: m.centroideLat, lng: m.centroideLng },
    }));
  }
}
