import 'reflect-metadata';
import 'dotenv/config';
import {
  VALHALLA_URL_POR_DEFECTO,
  VALHALLA_VERSION_RED_POR_DEFECTO,
} from '../config/env.schema';
import { dataSource } from '../database/data-source';
import { TrasladoRepository } from '../modules/traslados/repositories/traslado.repository';
import { TrasladosService } from '../modules/traslados/services/traslados.service';
import { ValhallaClient } from '../modules/traslados/services/valhalla.client';
import {
  PERFILES_TRASLADO,
  type PerfilTraslado,
} from '../modules/traslados/tipos';

/**
 * CLI del worker de traslados (OLA-3-B2). Sin Nest: `tsx` no emite la metadata
 * de decoradores, así que se construyen el DataSource y los servicios a mano
 * (mismo patrón que `cli:import-pois`).
 *
 * Uso:
 *   corepack pnpm --filter api cli:traslados
 *   corepack pnpm --filter api cli:traslados --perfil=auto --limite=500
 *   corepack pnpm --filter api cli:traslados --polylines
 *
 * Contra la base de pruebas: `$env:NODE_ENV='test'` antes de invocarla.
 */

export interface OpcionesCli {
  perfiles: PerfilTraslado[];
  limite?: number;
  polylines: boolean;
}

const USO =
  'Uso: pnpm --filter api cli:traslados ' +
  '[--perfil=auto|caminando|bicicleta|todos] [--limite=N] [--polylines]\n';

function esPerfil(valor: string): valor is PerfilTraslado {
  return (PERFILES_TRASLADO as readonly string[]).includes(valor);
}

/** Argumentos de la CLI; se exporta para probarlos sin tocar la base. */
export function parsearArgumentos(
  argumentos: readonly string[],
): OpcionesCli {
  let perfil = 'todos';
  let limite: number | undefined;
  let polylines = false;

  for (const argumento of argumentos) {
    if (argumento === '--polylines') {
      polylines = true;
      continue;
    }
    if (argumento.startsWith('--perfil=')) {
      perfil = argumento.slice('--perfil='.length).trim();
      continue;
    }
    if (argumento.startsWith('--limite=')) {
      const crudo = argumento.slice('--limite='.length).trim();
      const numero = Number(crudo);
      if (!Number.isInteger(numero) || numero <= 0) {
        throw new Error(`--limite debe ser un entero positivo (llegó "${crudo}").`);
      }
      limite = numero;
      continue;
    }
    if (argumento === '--help' || argumento === '-h') {
      throw new Error('ayuda');
    }
    throw new Error(`Argumento desconocido: ${argumento}`);
  }

  if (perfil === 'todos') {
    return { perfiles: [...PERFILES_TRASLADO], limite, polylines };
  }
  if (!esPerfil(perfil)) {
    throw new Error(
      `--perfil inválido ("${perfil}"); usa auto, caminando, bicicleta o todos.`,
    );
  }
  return { perfiles: [perfil], limite, polylines };
}

function leerValhalla(): { url: string; versionRed: string } {
  const leer = (clave: string, defecto: string): string => {
    const crudo = process.env[clave];
    if (crudo === undefined || crudo.trim() === '') {
      return defecto;
    }
    return crudo.trim();
  };
  return {
    url: leer('VALHALLA_URL', VALHALLA_URL_POR_DEFECTO),
    versionRed: leer(
      'VALHALLA_VERSION_RED',
      VALHALLA_VERSION_RED_POR_DEFECTO,
    ),
  };
}

async function imprimirCobertura(servicio: TrasladosService): Promise<void> {
  const cobertura = await servicio.resumenCobertura();
  process.stdout.write('Cobertura de la matriz (vigentes / esperados):\n');
  for (const fila of cobertura) {
    const porcentaje =
      fila.esperados > 0
        ? ((fila.calculados / fila.esperados) * 100).toFixed(1)
        : '0.0';
    process.stdout.write(
      `  ${fila.perfil.padEnd(10)} ${fila.calculados}/${fila.esperados} ` +
        `(${porcentaje} %), pendientes ${fila.pendientes}\n`,
    );
  }
}

async function ejecutarCli(): Promise<void> {
  let opciones: OpcionesCli;
  try {
    opciones = parsearArgumentos(process.argv.slice(2));
  } catch (error) {
    if (error instanceof Error && error.message === 'ayuda') {
      process.stdout.write(USO);
      return;
    }
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n${USO}`,
    );
    process.exitCode = 1;
    return;
  }

  const valhalla = leerValhalla();

  await dataSource.initialize();
  try {
    const repositorio = new TrasladoRepository(dataSource);
    const servicio = new TrasladosService(
      repositorio,
      new ValhallaClient({ baseUrl: valhalla.url }),
      { versionRed: valhalla.versionRed },
    );

    process.stdout.write(
      `Valhalla: ${valhalla.url} (version_red ${valhalla.versionRed})\n`,
    );

    let errores = 0;
    if (opciones.polylines) {
      for (const perfil of opciones.perfiles) {
        const resultado = await servicio.procesarPolylines({
          perfil,
          limite: opciones.limite,
        });
        process.stdout.write(
          `Trazos ${perfil}: ${resultado.trazos} calculados, ` +
            `${resultado.pendientes} pendientes.\n`,
        );
        errores += resultado.errores.length;
        for (const error of resultado.errores) {
          process.stderr.write(
            `  ERROR ${perfil} ${error.origenId ?? '?'} → ` +
              `${error.destinoId ?? '?'}: ${error.mensaje}\n`,
          );
        }
      }
    } else {
      const resultado = await servicio.procesarMatriz({
        perfiles: opciones.perfiles,
        limite: opciones.limite,
      });
      process.stdout.write(
        `Matriz: ${resultado.escritos} pares escritos en ${resultado.perfiles.join(', ')}.\n`,
      );
      errores += resultado.errores.length;
      for (const error of resultado.errores.slice(0, 50)) {
        process.stderr.write(
          `  ERROR ${error.perfil} ${error.origenId ?? '?'} → ` +
            `${error.destinoId ?? '?'}: ${error.mensaje}\n`,
        );
      }
      if (resultado.errores.length > 50) {
        process.stderr.write(
          `  … ${resultado.errores.length - 50} error(es) más.\n`,
        );
      }
    }

    await imprimirCobertura(servicio);

    if (errores > 0) {
      process.stderr.write(
        `Terminado con ${errores} error(es): la cobertura quedó incompleta.\n`,
      );
      process.exitCode = 1;
    }
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

if (require.main === module) {
  ejecutarCli().catch((error: unknown) => {
    process.stderr.write(
      `Error inesperado en traslados: ${
        error instanceof Error ? error.message : String(error)
      }\n`,
    );
    process.exitCode = 1;
  });
}
