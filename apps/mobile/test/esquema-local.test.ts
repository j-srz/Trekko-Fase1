import { migraciones } from '@/core/db/migraciones';
import { esquema, NOMBRES_TABLAS, VERSION_ESQUEMA } from '@/core/db/schema';

/**
 * OLA-1-B4 / OLA-4-B2 — esquema local. No abre WatermelonDB (Jest no tiene el
 * puente nativo): valida la forma declarada y que cada migración sea aditiva.
 */
describe('esquema local v4 (OLA-4)', () => {
  it('declara la versión 4 y conserva las columnas de Ola 1', () => {
    expect(VERSION_ESQUEMA).toBe(4);
    expect(esquema.version).toBe(4);

    const pois = esquema.tables[NOMBRES_TABLAS.pois];
    expect(pois).toBeDefined();
    expect(pois?.columns.es_ejemplo).toMatchObject({
      type: 'boolean',
      isOptional: true,
    });
    expect(pois?.columns.destino_id).toMatchObject({
      type: 'number',
      isOptional: true,
    });
    expect(pois?.columns.contacto_origen).toMatchObject({
      type: 'string',
      isOptional: true,
    });
    expect(pois?.columns.tipo).toMatchObject({
      type: 'string',
      isOptional: true,
    });
  });

  it('incluye las tablas del modelo final y las columnas de transporte', () => {
    for (const tabla of [
      NOMBRES_TABLAS.fichas,
      NOMBRES_TABLAS.lugares,
      NOMBRES_TABLAS.servicios,
      NOMBRES_TABLAS.actividades,
      NOMBRES_TABLAS.tarifas,
      NOMBRES_TABLAS.prestadores,
      NOMBRES_TABLAS.media,
      NOMBRES_TABLAS.horarios,
      NOMBRES_TABLAS.aportes,
      NOMBRES_TABLAS.resenas,
    ]) {
      expect(esquema.tables[tabla]).toBeDefined();
    }

    const itinerarios = esquema.tables[NOMBRES_TABLAS.itinerarios];
    expect(itinerarios?.columns.modo_transporte).toMatchObject({
      type: 'string',
      isOptional: true,
    });
    expect(itinerarios?.columns.distancia_total_m).toMatchObject({
      type: 'number',
      isOptional: true,
    });
  });

  it('incluye una migración aditiva a la versión 4', () => {
    expect(migraciones.maxVersion).toBe(4);
    const paso = migraciones.sortedMigrations.find(
      (migracion) => migracion.toVersion === 4,
    );
    expect(paso).toBeDefined();
    expect(paso?.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'add_columns',
          table: NOMBRES_TABLAS.pois,
        }),
        expect.objectContaining({
          type: 'create_table',
          schema: expect.objectContaining({ name: NOMBRES_TABLAS.fichas }),
        }),
      ]),
    );
  });
});
