import bcrypt from 'bcrypt';
import { dataSource } from '../src/database/data-source';
import {
  ejecutarSeedDemo,
  ejecutarSeedDev,
  type ResumenSeed,
} from '../src/database/seeds';
import { CATEGORIAS_F1 } from '../src/database/seeds/categorias';
import { leerMunicipiosCsv, MUNICIPIOS_F1 } from '../src/database/seeds/municipios';
import {
  construirPoisF1,
  TOTAL_POIS_POR_MUNICIPIO,
} from '../src/database/seeds/pois';
import { CORREO_SISTEMA, PERFILES_DEV } from '../src/database/seeds/usuarios';

/**
 * DB-03 — seeds base de Fase 1 con catálogo ampliado (CAT-01).
 * Ejecuta el seed DOS veces sobre `trekko_test` y verifica que la carga sea
 * idempotente: 5 municipios, 6 categorías, 1 admin, 1 usuario de sistema y
 * ~500 POIs (100 por municipio), sin duplicados ni etiquetas `[DEMO]`.
 * También comprueba el bloqueo en producción.
 */

const CORREO_ADMIN = 'admin-seed-prueba@trekko.local';
const PASSWORD_ADMIN = 'Clave-De-Prueba-123';
const COSTO_BCRYPT = 12;

interface FilaMunicipio {
  clave: string;
  nombre: string;
  es_pueblo_magico: boolean;
  lat: number;
  lng: number;
  srid: number;
}

interface FilaCategoria {
  slug: string;
  nombre: string;
  tipo_gasto: string;
}

interface FilaUsuario {
  correo: string;
  roles: string[];
  modo_activo: string;
  hash_password: string | null;
  proveedor_auth: string;
  acepto_aviso: boolean;
}

interface FilaPoi {
  nombre: string;
  municipio: string;
  verificado_en_campo: boolean;
  costo_promedio: string;
  duracion_visita_min: number;
  contacto: Record<string, unknown>;
  horario: Record<string, [string, string][]>;
  fotos: string[];
  destacado: boolean;
  es_ejemplo: boolean;
  num_resenas: number;
  puntuacion_visible: string | null;
  lat: number;
  lng: number;
  centro_lat: number;
  centro_lng: number;
}

let resumenPrimera: ResumenSeed;
let resumenSegunda: ResumenSeed;
let resumenDev: ResumenSeed;
let hashAdminPrimera = '';
let hashAdminSegunda = '';
let hashSistema = '';
const MUNICIPIOS_SEED = leerMunicipiosCsv();
const POIS_SEED = construirPoisF1(MUNICIPIOS_SEED);

async function contar(sql: string, parametros: unknown[] = []): Promise<number> {
  const filas = await dataSource.query<Array<{ total: number }>>(sql, parametros);
  return filas[0]?.total ?? 0;
}

describe('DB-03 — seeds base de Fase 1', () => {
  beforeAll(async () => {
    process.env.ADMIN_SEED_CORREO = CORREO_ADMIN;
    process.env.ADMIN_SEED_PASSWORD = PASSWORD_ADMIN;
    process.env.BCRYPT_COST = String(COSTO_BCRYPT);

    await dataSource.initialize();
    await dataSource.runMigrations();

    // Arranque limpio de los datos que este seed crea. El resto de la BD de
    // pruebas no se toca: los municipios y categorías se validan por clave.
    // DB-04: `ruta_poi` referencia POIs con ON DELETE RESTRICT y `ruta.autor_id`
    // referencia al usuario de sistema sin cascada, así que se limpian antes.
    await dataSource.query('DELETE FROM itinerario');
    await dataSource.query('DELETE FROM ruta');
    await dataSource.query('DELETE FROM usuario WHERE correo IN ($1, $2)', [
      CORREO_ADMIN,
      CORREO_SISTEMA,
    ]);
    await dataSource.query('DELETE FROM usuario WHERE correo = ANY($1::citext[])', [
      PERFILES_DEV.map((perfil) => perfil.correo),
    ]);
    await dataSource.query(
      'DELETE FROM poi WHERE municipio_id IN (SELECT id FROM municipio WHERE clave = ANY($1))',
      [MUNICIPIOS_F1.map((municipio) => municipio.clave)],
    );

    resumenDev = await ejecutarSeedDev(dataSource);
    const poisTrasDev = await contar(
      'SELECT count(*)::int AS total FROM poi WHERE municipio_id IN (SELECT id FROM municipio WHERE clave = ANY($1))',
      [MUNICIPIOS_F1.map((municipio) => municipio.clave)],
    );
    expect(poisTrasDev).toBe(0);

    resumenPrimera = await ejecutarSeedDemo(dataSource);

    const trasPrimera = await dataSource.query<Array<{ hash_password: string | null }>>(
      'SELECT hash_password FROM usuario WHERE correo = $1',
      [CORREO_ADMIN],
    );
    hashAdminPrimera = trasPrimera[0]?.hash_password ?? '';

    resumenSegunda = await ejecutarSeedDemo(dataSource);

    const trasSegunda = await dataSource.query<Array<{ hash_password: string | null }>>(
      'SELECT hash_password FROM usuario WHERE correo = $1',
      [CORREO_ADMIN],
    );
    hashAdminSegunda = trasSegunda[0]?.hash_password ?? '';

    const sistema = await dataSource.query<Array<{ hash_password: string | null }>>(
      'SELECT hash_password FROM usuario WHERE correo = $1',
      [CORREO_SISTEMA],
    );
    hashSistema = sistema[0]?.hash_password ?? '';
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      try {
        // Deja `trekko_test` como estaba: el catálogo de 500 POIs no debe
        // contaminar otras suites (p. ej. catálogo/radio).
        await dataSource.query('DELETE FROM itinerario');
        await dataSource.query('DELETE FROM ruta');
        await dataSource.query(
          'DELETE FROM poi WHERE municipio_id IN (SELECT id FROM municipio WHERE clave = ANY($1))',
          [MUNICIPIOS_F1.map((municipio) => municipio.clave)],
        );
        await dataSource.query('DELETE FROM usuario WHERE correo IN ($1, $2)', [
          CORREO_ADMIN,
          CORREO_SISTEMA,
        ]);
        await dataSource.query('DELETE FROM usuario WHERE correo = ANY($1::citext[])', [
          PERFILES_DEV.map((perfil) => perfil.correo),
        ]);
      } finally {
        await dataSource.destroy();
      }
    }
  });

  it('se niega a ejecutarse con NODE_ENV=production', async () => {
    const anterior = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await expect(ejecutarSeedDev(dataSource)).rejects.toThrow(/production/i);
      await expect(ejecutarSeedDemo(dataSource)).rejects.toThrow(/production/i);
    } finally {
      if (anterior === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = anterior;
      }
    }
  });

  it('siembra exactamente 5 municipios con el centroide oficial de INEGI', async () => {
    const esperados = leerMunicipiosCsv();
    expect(esperados).toHaveLength(5);

    const filas = await dataSource.query<FilaMunicipio[]>(
      `
        SELECT
          clave, nombre, es_pueblo_magico,
          ST_Y(centroide) AS lat, ST_X(centroide) AS lng, ST_SRID(centroide) AS srid
        FROM municipio
        WHERE clave = ANY($1)
      `,
      [MUNICIPIOS_F1.map((municipio) => municipio.clave)],
    );

    expect(filas).toHaveLength(5);

    for (const esperado of esperados) {
      const fila = filas.find((candidata) => candidata.clave === esperado.clave);
      expect(fila).toBeDefined();
      expect(fila?.nombre).toBe(esperado.nombre);
      expect(fila?.es_pueblo_magico).toBe(esperado.esPuebloMagico);
      expect(fila?.lat).toBeCloseTo(esperado.lat, 6);
      expect(fila?.lng).toBeCloseTo(esperado.lng, 6);
      expect(fila?.srid).toBe(4326);
    }
  });

  it('siembra los 5 destinos con la clave INEGI correcta', async () => {
    const filas = await dataSource.query<
      Array<{ slug: string; muni: string; clave_inegi: string }>
    >(
      `
        SELECT d.slug, m.clave AS muni, m.clave_inegi
        FROM destino d
        JOIN municipio m ON m.id = d.municipio_id
        WHERE d.slug = ANY($1)
        ORDER BY d.slug
      `,
      [MUNICIPIOS_F1.map((municipio) => municipio.clave)],
    );

    expect(filas).toHaveLength(5);
    expect(filas).toEqual(
      expect.arrayContaining([
        { slug: 'aguascalientes', muni: 'aguascalientes', clave_inegi: '01001' },
        { slug: 'calvillo', muni: 'calvillo', clave_inegi: '01003' },
        { slug: 'real-de-asientos', muni: 'real-de-asientos', clave_inegi: '01002' },
        { slug: 'san-jose-de-gracia', muni: 'san-jose-de-gracia', clave_inegi: '01008' },
        { slug: 'pabellon-de-hidalgo', muni: 'pabellon-de-hidalgo', clave_inegi: '01007' },
      ]),
    );
  });

  it('siembra las 6 categorías con su tipo de gasto', async () => {
    const filas = await dataSource.query<FilaCategoria[]>(
      'SELECT slug, nombre, tipo_gasto FROM categoria WHERE slug = ANY($1)',
      [CATEGORIAS_F1.map((categoria) => categoria.slug)],
    );

    expect(filas).toHaveLength(6);

    for (const esperada of CATEGORIAS_F1) {
      const fila = filas.find((candidata) => candidata.slug === esperada.slug);
      expect(fila).toMatchObject({
        slug: esperada.slug,
        nombre: esperada.nombre,
        tipo_gasto: esperada.tipoGasto,
      });
    }
  });

  it('crea un único admin con hash bcrypt costo 12 y rol admin activo', async () => {
    const filas = await dataSource.query<FilaUsuario[]>(
      `
        SELECT correo, roles::text[] AS roles, modo_activo, hash_password, proveedor_auth,
               acepto_aviso_en IS NOT NULL AS acepto_aviso
        FROM usuario
        WHERE correo = $1
      `,
      [CORREO_ADMIN],
    );

    expect(filas).toHaveLength(1);
    const admin = filas[0];
    expect(admin?.roles).toEqual(expect.arrayContaining(['explorador', 'admin']));
    expect(admin?.modo_activo).toBe('admin');
    expect(admin?.proveedor_auth).toBe('local');
    expect(admin?.acepto_aviso).toBe(true);
    expect(admin?.hash_password).toMatch(/^\$2[ab]\$12\$/);
    expect(await bcrypt.compare(PASSWORD_ADMIN, admin?.hash_password ?? '')).toBe(true);
  });

  it('crea un único usuario de sistema sin login posible', async () => {
    const filas = await dataSource.query<FilaUsuario[]>(
      `
        SELECT correo, roles::text[] AS roles, modo_activo, hash_password, proveedor_auth,
               acepto_aviso_en IS NOT NULL AS acepto_aviso
        FROM usuario
        WHERE correo = $1
      `,
      [CORREO_SISTEMA],
    );

    expect(filas).toHaveLength(1);
    const sistema = filas[0];
    expect(sistema?.proveedor_auth).toBe('local');
    expect(sistema?.roles).toEqual(['explorador']);
    expect(sistema?.modo_activo).toBe('explorador');
    expect(sistema?.hash_password).toMatch(/^\$2[ab]\$12\$/);
    expect(hashSistema).not.toBe(hashAdminPrimera);
    // El valor hasheado se descartó: ninguna contraseña conocida coincide.
    for (const intento of ['', 'sistema', 'trekko', PASSWORD_ADMIN]) {
      expect(await bcrypt.compare(intento, hashSistema)).toBe(false);
    }
  });

  it('crea los seis perfiles de desarrollo sin duplicarlos', async () => {
    const correos = [
      CORREO_ADMIN,
      CORREO_SISTEMA,
      ...PERFILES_DEV.map((perfil) => perfil.correo),
    ];
    const filas = await dataSource.query<Array<{ correo: string }>>(
      'SELECT correo FROM usuario WHERE correo = ANY($1::citext[])',
      [correos],
    );

    expect(filas).toHaveLength(6);
    expect(filas.map((fila) => fila.correo).sort()).toEqual(
      [...correos].sort(),
    );
  });

  it('es idempotente: la segunda corrida no duplica ni reescribe contraseñas', async () => {
    expect(resumenDev.admin).toBe('creado');
    expect(resumenDev.sistema).toBe('creado');
    expect(resumenDev.pois.total).toBe(0);
    expect(resumenDev.destinos).toBe(5);

    expect(resumenPrimera.admin).toBe('existente');
    expect(resumenPrimera.sistema).toBe('existente');
    expect(resumenPrimera.pois.insertados).toBe(POIS_SEED.length);
    expect(resumenPrimera.pois.total).toBe(POIS_SEED.length);

    expect(resumenSegunda.admin).toBe('existente');
    expect(resumenSegunda.sistema).toBe('existente');
    expect(resumenSegunda.pois.insertados).toBe(0);
    expect(resumenSegunda.pois.existentes).toBe(POIS_SEED.length);
    expect(resumenSegunda.pois.total).toBe(POIS_SEED.length);

    expect(hashAdminSegunda).toBe(hashAdminPrimera);
    expect(hashAdminSegunda).not.toBe('');

    expect(
      await contar('SELECT count(*)::int AS total FROM municipio WHERE clave = ANY($1)', [
        MUNICIPIOS_F1.map((municipio) => municipio.clave),
      ]),
    ).toBe(5);
    expect(
      await contar('SELECT count(*)::int AS total FROM categoria WHERE slug = ANY($1)', [
        CATEGORIAS_F1.map((categoria) => categoria.slug),
      ]),
    ).toBe(6);
    expect(
      await contar('SELECT count(*)::int AS total FROM destino WHERE slug = ANY($1)', [
        MUNICIPIOS_F1.map((municipio) => municipio.clave),
      ]),
    ).toBe(5);
    expect(
      await contar('SELECT count(*)::int AS total FROM usuario WHERE correo IN ($1, $2)', [
        CORREO_ADMIN,
        CORREO_SISTEMA,
      ]),
    ).toBe(2);
  });

  it('seed:demo siembra 100 POIs por municipio, marcados como ejemplo y sin reseñas', async () => {
    const filas = await dataSource.query<FilaPoi[]>(
      `
        SELECT
          p.nombre,
          m.clave AS municipio,
          p.verificado_en_campo,
          p.costo_promedio::text,
          p.duracion_visita_min,
          COALESCE(jsonb_strip_nulls(jsonb_build_object(
            'telefono', f.telefono,
            'whatsapp', f.whatsapp,
            'sitio_web', f.sitio_web
          )), '{}'::jsonb) AS contacto,
          horario_de_lugar(p.id) AS horario,
          fotos_de_lugar(p.id) AS fotos,
          p.destacado,
          p.es_ejemplo,
          p.num_resenas,
          p.puntuacion_visible::text,
          ST_Y(p.ubicacion) AS lat,
          ST_X(p.ubicacion) AS lng,
          ST_Y(m.centroide) AS centro_lat,
          ST_X(m.centroide) AS centro_lng
        FROM poi p
        JOIN ficha f ON f.id = p.ficha_id
        JOIN municipio m ON m.id = p.municipio_id
        WHERE m.clave = ANY($1)
        ORDER BY m.clave, p.nombre
      `,
      [MUNICIPIOS_F1.map((municipio) => municipio.clave)],
    );

    expect(filas).toHaveLength(POIS_SEED.length);
    expect(filas).toHaveLength(TOTAL_POIS_POR_MUNICIPIO * MUNICIPIOS_F1.length);

    // Exactamente 100 por municipio y nombres únicos dentro del municipio.
    const porMunicipio = new Map<string, number>();
    const nombres = new Set<string>();
    for (const fila of filas) {
      porMunicipio.set(fila.municipio, (porMunicipio.get(fila.municipio) ?? 0) + 1);
      nombres.add(`${fila.municipio}|${fila.nombre}`);
    }
    expect([...porMunicipio.keys()].sort()).toEqual(
      MUNICIPIOS_F1.map((municipio) => municipio.clave).sort(),
    );
    for (const cantidad of porMunicipio.values()) {
      expect(cantidad).toBe(TOTAL_POIS_POR_MUNICIPIO);
    }
    expect(nombres.size).toBe(filas.length);

    for (const fila of filas) {
      // Sin prefijos ni marcas de demostración en el nombre.
      expect(fila.nombre.startsWith('[DEMO]')).toBe(false);
      expect(fila.nombre.toLowerCase()).not.toContain('[demo]');
      expect(fila.verificado_en_campo).toBe(false);
      expect(fila.contacto).toEqual({});
      expect(fila.es_ejemplo).toBe(true);
      expect(fila.num_resenas).toBe(0);
      expect(fila.puntuacion_visible).toBeNull();

      // Sin fotos inventadas: el catálogo demo deja media/fotos vacías.
      expect(fila.fotos).toEqual([]);

      const costo = Number(fila.costo_promedio);
      expect(costo).toBeGreaterThanOrEqual(0);
      expect(costo).toBeLessThanOrEqual(3000);
      expect(fila.duracion_visita_min).toBeGreaterThanOrEqual(15);
      expect(fila.duracion_visita_min).toBeLessThanOrEqual(240);

      // Coordenadas aproximadas dentro del municipio (espiral alrededor del
      // centroide oficial), nunca exactamente el centroide.
      const dLat = Math.abs(fila.lat - fila.centro_lat);
      const dLng = Math.abs(fila.lng - fila.centro_lng);
      expect(dLat).toBeGreaterThan(0);
      expect(dLng).toBeGreaterThan(0);
      expect(dLat).toBeLessThanOrEqual(0.0300001);
      expect(dLng).toBeLessThanOrEqual(0.0300001);
    }

    // Horarios variados: al menos uno cierra domingo y al menos uno abre 24 h.
    expect(filas.some((fila) => (fila.horario.dom ?? []).length === 0)).toBe(true);
    expect(
      filas.some(
        (fila) =>
          fila.horario.dom?.[0]?.[0] === '00:00' && fila.horario.dom?.[0]?.[1] === '24:00',
      ),
    ).toBe(true);
    expect(filas.some((fila) => fila.destacado)).toBe(true);
  });
});
