import 'reflect-metadata';
import 'dotenv/config';
import { dataSource } from '../data-source';
import { ejecutarSeedDemo } from './operaciones';

async function principal(): Promise<void> {
  await dataSource.initialize();
  try {
    const resultado = await ejecutarSeedDemo(dataSource);
    process.stdout.write(
      [
        'Seed demo completado (todo es_ejemplo = true):',
        `  municipios: ${resultado.municipios}`,
        `  destinos: ${resultado.destinos}`,
        `  categorias: ${resultado.categorias}`,
        `  admin: ${resultado.admin}`,
        `  sistema: ${resultado.sistema}`,
        `  perfiles nuevos: ${resultado.perfiles}`,
        `  POIs: ${resultado.pois.total} ` +
          `(insertados: ${resultado.pois.insertados}, existentes: ${resultado.pois.existentes})`,
        `  Rutas Originals: ${resultado.rutasOriginals.total} ` +
          `(insertadas: ${resultado.rutasOriginals.insertadas}, existentes: ${resultado.rutasOriginals.existentes})`,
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
    process.stderr.write(`seed:demo falló: ${mensaje}\n`);
    process.exitCode = 1;
  });
}
