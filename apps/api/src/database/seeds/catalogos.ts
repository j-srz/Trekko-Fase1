import 'reflect-metadata';
import 'dotenv/config';
import { dataSource } from '../data-source';
import { ejecutarSeedCatalogos } from './operaciones';

async function principal(): Promise<void> {
  await dataSource.initialize();
  try {
    const resultado = await ejecutarSeedCatalogos(dataSource);
    process.stdout.write(
      [
        'Seed de catálogos completado:',
        `  municipios: ${resultado.municipios}`,
        `  destinos: ${resultado.destinos}`,
        `  categorias: ${resultado.categorias}`,
        '',
      ].join('\n'),
    );
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

if (require.main === module) {
  void principal().catch((error: unknown) => {
    const mensaje = error instanceof Error ? error.message : String(error);
    process.stderr.write(`seed:catalogos falló: ${mensaje}\n`);
    process.exitCode = 1;
  });
}
