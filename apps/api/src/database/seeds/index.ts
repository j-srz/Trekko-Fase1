import 'reflect-metadata';
import 'dotenv/config';
import { dataSource } from '../data-source';
import { ejecutarSeedDev, type ResumenSeed } from './operaciones';

export {
  ejecutarSeedCatalogos,
  ejecutarSeedDemo,
  ejecutarSeedDev,
  ejecutarSeedPerfiles,
  type ResumenCatalogos,
  type ResumenSeed,
} from './operaciones';

/**
 * OLA-1-B5 — `seed:dev` deja de sembrar POIs.
 *
 * Solo crea los seis perfiles y los catálogos (municipios, destinos y
 * categorías). El catálogo sintético se ejecuta explícitamente con
 * `seed:demo`, siempre con `es_ejemplo = true`.
 */
export async function ejecutarSeed(ds: typeof dataSource): Promise<ResumenSeed> {
  return ejecutarSeedDev(ds);
}

async function principal(): Promise<void> {
  await dataSource.initialize();
  try {
    const resumen = await ejecutarSeedDev(dataSource);
    process.stdout.write(
      [
        'Seed dev completado (sin POIs):',
        `  municipios: ${resumen.municipios}`,
        `  destinos: ${resumen.destinos}`,
        `  categorias: ${resumen.categorias}`,
        `  admin: ${resumen.admin}`,
        `  sistema: ${resumen.sistema}`,
        `  perfiles nuevos: ${resumen.perfiles}`,
        '',
      ].join('\n'),
    );
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

// Solo se ejecuta como CLI; importarlo desde una prueba no siembra nada.
if (require.main === module) {
  void principal().catch((error: unknown) => {
    const mensaje = error instanceof Error ? error.message : String(error);
    process.stderr.write(`seed:dev falló: ${mensaje}\n`);
    process.exitCode = 1;
  });
}
