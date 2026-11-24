import 'reflect-metadata';
import 'dotenv/config';
import { DataSource, type DataSourceOptions } from 'typeorm';

type DestinoBd = 'dev' | 'test';

/**
 * Destino de la conexión:
 * - Pruebas: NODE_ENV=test (Jest lo define) o script `db:migrate:test`.
 * - Desarrollo: cualquier otro caso.
 */
function resolverDestino(): DestinoBd {
  const porPruebas =
    process.env.NODE_ENV === 'test' ||
    process.env.npm_lifecycle_event === 'db:migrate:test';

  return porPruebas ? 'test' : 'dev';
}

function obtenerUrl(destino: DestinoBd): string {
  const variable = destino === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
  const url = process.env[variable];

  if (!url) {
    throw new Error(
      `Falta la variable de entorno ${variable}. ` +
        'Copia apps/api/.env.example a apps/api/.env y completa los valores.',
    );
  }

  return url;
}

/** Ruta absoluta de la carpeta de migraciones compatible con Windows y POSIX. */
const carpetaMigraciones = `${__dirname.replace(/\\/g, '/')}/migrations/*.{ts,js}`;

const opciones: DataSourceOptions = {
  type: 'postgres',
  url: obtenerUrl(resolverDestino()),
  // Nunca sincronizar el esquema: todo cambio pasa por migraciones versionadas.
  synchronize: false,
  migrationsRun: false,
  logging: ['error'],
  entities: [],
  migrations: [carpetaMigraciones],
};

export const dataSource = new DataSource(opciones);
