import { migraciones } from '@/core/db/migraciones';
import { esquema, NOMBRES_TABLAS, VERSION_ESQUEMA } from '@/core/db/schema';

/**
 * OLA-1-B4 — esquema local v3. No abre WatermelonDB (Jest no tiene el puente
 * nativo): valida la forma declarada y que la migración v2→v3 sea aditiva.
 */
describe('esquema local v3 (OLA-1)', () => {
  it('declara la versión 3 y las columnas nuevas en pois', () => {
    expect(VERSION_ESQUEMA).toBe(3);
    expect(esquema.version).toBe(3);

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
  });

  it('incluye una migración aditiva a la versión 3', () => {
    expect(migraciones.maxVersion).toBe(3);
    const paso = migraciones.sortedMigrations.find((migracion) => migracion.toVersion === 3);
    expect(paso).toBeDefined();
    expect(paso?.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'add_columns',
          table: NOMBRES_TABLAS.pois,
        }),
      ]),
    );
  });
});
