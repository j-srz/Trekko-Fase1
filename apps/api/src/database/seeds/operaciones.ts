import type { DataSource, EntityManager } from 'typeorm';

import { CATEGORIAS_F1, sembrarCategorias } from './categorias';
import { leerDestinosCsv, sembrarDestinos } from './destinos';
import { leerMunicipiosCsv, sembrarMunicipios, type MunicipioSeed } from './municipios';
import { sembrarPois, type ResultadoPois } from './pois';
import {
  sembrarRutasOriginals,
  type ResultadoRutasOriginals,
} from './rutas-originals';
import {
  leerCredencialesAdmin,
  sembrarUsuarios,
  type ResultadoUsuarios,
} from './usuarios';

/**
 * OLA-1-B5 — operaciones de seed separadas.
 *
 * - `seed:perfiles`  → los seis perfiles de desarrollo.
 * - `seed:catalogos` → municipios, destinos y categorías.
 * - `seed:dev`       → perfiles + catálogos (sin POIs ni rutas).
 * - `seed:demo`      → catálogo sintético con `es_ejemplo = true` y rutas de
 *                      demostración.
 *
 * Ninguna borra datos existentes y todas son idempotentes.
 */

export interface ResumenCatalogos {
  municipios: number;
  destinos: number;
  categorias: number;
}

export interface ResumenSeed extends ResumenCatalogos, ResultadoUsuarios {
  pois: ResultadoPois;
  rutasOriginals: ResultadoRutasOriginals;
}

const SIN_POIS: ResultadoPois = { insertados: 0, existentes: 0, total: 0 };
const SIN_RUTAS: ResultadoRutasOriginals = { insertadas: 0, existentes: 0, total: 0 };

function bloquearProduccion(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Los seeds de desarrollo están bloqueados con NODE_ENV=production: nunca se ejecutan en producción.',
    );
  }
}

async function sembrarCatalogos(
  manager: EntityManager,
  municipios: readonly MunicipioSeed[],
  destinos: ReturnType<typeof leerDestinosCsv>,
): Promise<ResumenCatalogos> {
  await sembrarMunicipios(manager, municipios);
  const destinosSembrados = await sembrarDestinos(manager, destinos);
  await sembrarCategorias(manager, CATEGORIAS_F1);
  return {
    municipios: municipios.length,
    destinos: destinosSembrados,
    categorias: CATEGORIAS_F1.length,
  };
}

export async function ejecutarSeedCatalogos(ds: DataSource): Promise<ResumenCatalogos> {
  bloquearProduccion();
  const municipios = leerMunicipiosCsv();
  const destinos = leerDestinosCsv();
  return ds.transaction((manager) => sembrarCatalogos(manager, municipios, destinos));
}

export async function ejecutarSeedPerfiles(ds: DataSource): Promise<ResultadoUsuarios> {
  bloquearProduccion();
  const credenciales = leerCredencialesAdmin();
  return ds.transaction((manager) => sembrarUsuarios(manager, credenciales));
}

export async function ejecutarSeedDev(ds: DataSource): Promise<ResumenSeed> {
  bloquearProduccion();
  const credenciales = leerCredencialesAdmin();
  const municipios = leerMunicipiosCsv();
  const destinos = leerDestinosCsv();

  const resultado = await ds.transaction(async (manager) => {
    const usuarios = await sembrarUsuarios(manager, credenciales);
    const catalogos = await sembrarCatalogos(manager, municipios, destinos);
    return { usuarios, catalogos };
  });

  return {
    ...resultado.catalogos,
    ...resultado.usuarios,
    pois: SIN_POIS,
    rutasOriginals: SIN_RUTAS,
  };
}

export async function ejecutarSeedDemo(ds: DataSource): Promise<ResumenSeed> {
  bloquearProduccion();
  const credenciales = leerCredencialesAdmin();
  const municipios = leerMunicipiosCsv();
  const destinos = leerDestinosCsv();

  const resultado = await ds.transaction(async (manager) => {
    const usuarios = await sembrarUsuarios(manager, credenciales);
    const catalogos = await sembrarCatalogos(manager, municipios, destinos);
    const pois = await sembrarPois(manager, municipios);
    const rutasOriginals = await sembrarRutasOriginals(manager);
    return { usuarios, catalogos, pois, rutasOriginals };
  });

  return {
    ...resultado.catalogos,
    ...resultado.usuarios,
    pois: resultado.pois,
    rutasOriginals: resultado.rutasOriginals,
  };
}
