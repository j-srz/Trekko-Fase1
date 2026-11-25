import 'reflect-metadata';
import 'dotenv/config';
import type { DataSource } from 'typeorm';
import { dataSource } from '../data-source';
import { leerMunicipiosCsv, sembrarMunicipios } from './municipios';
import { CATEGORIAS_F1, sembrarCategorias } from './categorias';
import { leerCredencialesAdmin, sembrarUsuarios } from './usuarios';
import { POIS_DEMO, sembrarPoisDemo, type ResultadoPoisDemo } from './pois-demo';
import {
  sembrarRutasOriginals,
  type ResultadoRutasOriginals,
} from './rutas-originals';

/**
 * DB-03 — Semillas base de Fase 1.
 *
 * Orden: municipios (CSV de INEGI) → categorías → usuarios → POIs demo.
 * Todo corre en una transacción: si algo falla no queda una carga a medias.
 *
 * Uso: `corepack pnpm --filter api seed:dev`
 * Bloqueado cuando `NODE_ENV=production` (§5.2 y §7).
 */

export interface ResumenSeed {
  municipios: number;
  categorias: number;
  admin: 'creado' | 'existente';
  sistema: 'creado' | 'existente';
  poisDemo: ResultadoPoisDemo;
  /** DB-04: rutas Trekko Originals sembradas sobre los POIs demo. */
  rutasOriginals: ResultadoRutasOriginals;
}

/**
 * Ejecuta el seed sobre un `DataSource` ya inicializado (la CLI lo abre; las
 * pruebas pasan el de `trekko_test`). No abre ni cierra conexiones.
 */
export async function ejecutarSeed(ds: DataSource): Promise<ResumenSeed> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'seed:dev está bloqueado con NODE_ENV=production: los seeds de desarrollo nunca se ejecutan en producción.',
    );
  }

  // Se validan antes de abrir transacción: un .env incompleto no toca la BD.
  const credenciales = leerCredencialesAdmin();
  const municipios = leerMunicipiosCsv();

  const { usuarios, poisDemo, rutasOriginals } = await ds.transaction(async (manager) => {
    await sembrarMunicipios(manager, municipios);
    await sembrarCategorias(manager, CATEGORIAS_F1);
    const usuariosSembrados = await sembrarUsuarios(manager, credenciales);
    const poisSembrados = await sembrarPoisDemo(manager, municipios, POIS_DEMO);
    // DB-04: depende de los POIs demo y del usuario sistema.
    const rutasSembradas = await sembrarRutasOriginals(manager);

    return {
      usuarios: usuariosSembrados,
      poisDemo: poisSembrados,
      rutasOriginals: rutasSembradas,
    };
  });

  return {
    municipios: municipios.length,
    categorias: CATEGORIAS_F1.length,
    admin: usuarios.admin,
    sistema: usuarios.sistema,
    poisDemo,
    rutasOriginals,
  };
}

async function principal(): Promise<void> {
  await dataSource.initialize();
  try {
    const resumen = await ejecutarSeed(dataSource);
    process.stdout.write(
      [
        'Seed DB-03 completado:',
        `  municipios: ${resumen.municipios}`,
        `  categorias: ${resumen.categorias}`,
        `  admin: ${resumen.admin}`,
        `  sistema: ${resumen.sistema}`,
        `  POIs demo: ${resumen.poisDemo.total} ` +
          `(insertados: ${resumen.poisDemo.insertados}, existentes: ${resumen.poisDemo.existentes})`,
        `  Rutas Originals: ${resumen.rutasOriginals.total} ` +
          `(insertadas: ${resumen.rutasOriginals.insertadas}, existentes: ${resumen.rutasOriginals.existentes})`,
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
