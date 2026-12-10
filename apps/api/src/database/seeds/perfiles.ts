import 'reflect-metadata';
import 'dotenv/config';
import { dataSource } from '../data-source';
import { ejecutarSeedPerfiles } from './operaciones';

async function principal(): Promise<void> {
  await dataSource.initialize();
  try {
    const resultado = await ejecutarSeedPerfiles(dataSource);
    process.stdout.write(
      [
        'Seed de perfiles completado:',
        `  admin: ${resultado.admin}`,
        `  sistema: ${resultado.sistema}`,
        `  perfiles nuevos: ${resultado.perfiles}`,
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
    process.stderr.write(`seed:perfiles falló: ${mensaje}\n`);
    process.exitCode = 1;
  });
}
