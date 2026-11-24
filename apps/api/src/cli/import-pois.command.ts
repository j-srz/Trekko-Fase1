import { NestFactory } from '@nestjs/core';
import type { Horario } from '@trekko/contracts';
import { readFile } from 'node:fs/promises';
import { AppModule } from '../app.module';
import {
  AdminCatalogoService,
  type ErrorImportacionPoi,
  type FilaImportacionPoi,
  type ResultadoImportacionPoi,
} from '../modules/catalogo';
import { parsearCsv } from './csv';

/** Encabezado exacto exigido por BACK-05 t3. */
export const COLUMNAS_CSV = [
  'nombre',
  'categoria_slug',
  'municipio_clave',
  'lat',
  'lng',
  'costo_promedio',
  'duracion_visita_min',
  'horario_json',
  'telefono',
  'whatsapp',
  'direccion',
  'descripcion',
] as const;

export interface OpcionesImportacion {
  /** `--dry-run`: valida y reporta, sin escribir. */
  seco: boolean;
}

export interface ResultadoImportacionCli {
  resultado: ResultadoImportacionPoi;
  erroresSintaxis: ErrorImportacionPoi[];
}

function numero(valor: string, defecto?: number): number {
  if (valor.trim() === '') {
    return defecto ?? Number.NaN;
  }
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : Number.NaN;
}

/**
 * Valida y ejecuta un CSV. Se exporta para poder probar el comando sin
 * levantar un proceso hijo (la CLI real solo añade lectura de archivo y
 * creación del contexto de Nest).
 */
export async function ejecutarImportacion(
  contenido: string,
  servicio: AdminCatalogoService,
  opciones: OpcionesImportacion,
): Promise<ResultadoImportacionCli> {
  const registros = parsearCsv(contenido);
  if (registros.length === 0) {
    throw new Error('El archivo CSV está vacío.');
  }

  const encabezado = registros[0].campos.map((campo) => campo.trim());
  if (
    encabezado.length !== COLUMNAS_CSV.length ||
    encabezado.some((campo, indice) => campo !== COLUMNAS_CSV[indice])
  ) {
    throw new Error(
      `Encabezado inválido. Se esperaba exactamente: ${COLUMNAS_CSV.join(',')}.`,
    );
  }

  const filas: FilaImportacionPoi[] = [];
  const erroresSintaxis: ErrorImportacionPoi[] = [];

  for (const registro of registros.slice(1)) {
    const linea = registro.linea;
    if (registro.campos.length !== COLUMNAS_CSV.length) {
      erroresSintaxis.push({
        linea,
        campo: 'columnas',
        mensaje: `Se esperaban ${COLUMNAS_CSV.length} columnas y llegaron ${registro.campos.length}.`,
      });
      continue;
    }

    const campos = registro.campos.map((campo) => campo.trim());
    const lat = numero(campos[3]);
    const lng = numero(campos[4]);
    const costo = numero(campos[5], 0);
    const duracion = numero(campos[6], 60);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      erroresSintaxis.push({
        linea,
        campo: 'lat',
        mensaje: 'lat y lng deben ser números.',
      });
    }
    if (Number.isNaN(costo)) {
      erroresSintaxis.push({
        linea,
        campo: 'costo_promedio',
        mensaje: 'Debe ser un número.',
      });
    }
    if (Number.isNaN(duracion)) {
      erroresSintaxis.push({
        linea,
        campo: 'duracion_visita_min',
        mensaje: 'Debe ser un número entero.',
      });
    }

    let horario: Horario = {} as Horario;
    if (campos[7] !== '') {
      try {
        const parseado: unknown = JSON.parse(campos[7]);
        if (typeof parseado !== 'object' || parseado === null) {
          throw new Error('no es un objeto');
        }
        horario = parseado as Horario;
      } catch {
        erroresSintaxis.push({
          linea,
          campo: 'horario_json',
          mensaje: 'Debe ser un JSON válido con el esquema de horario.',
        });
      }
    }

    filas.push({
      linea,
      datos: {
        nombre: campos[0],
        categoriaSlug: campos[1],
        municipioClave: campos[2],
        lat,
        lng,
        costoPromedio: costo,
        duracionVisitaMin: duracion,
        horario,
        telefono: campos[8] === '' ? undefined : campos[8],
        whatsapp: campos[9] === '' ? undefined : campos[9],
        direccion: campos[10] === '' ? undefined : campos[10],
        descripcion: campos[11] === '' ? undefined : campos[11],
      },
    });
  }

  if (erroresSintaxis.length > 0) {
    return {
      resultado: {
        validas: 0,
        insertados: 0,
        existentes: 0,
        errores: [],
      },
      erroresSintaxis,
    };
  }

  const resultado = await servicio.importar(filas, { seco: opciones.seco });
  return { resultado, erroresSintaxis: [] };
}

async function ejecutarCli(): Promise<void> {
  const argumentos = process.argv.slice(2);
  const seco = argumentos.includes('--dry-run');
  const archivo = argumentos.find((arg) => !arg.startsWith('--'));

  if (!archivo) {
    process.stderr.write(
      'Uso: pnpm --filter api cli:import-pois <archivo.csv> [--dry-run]\n',
    );
    process.exitCode = 1;
    return;
  }

  let contenido: string;
  try {
    contenido = await readFile(archivo, 'utf8');
  } catch {
    process.stderr.write(`No se pudo leer el archivo: ${archivo}\n`);
    process.exitCode = 1;
    return;
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });

  try {
    const servicio = app.get(AdminCatalogoService);
    const { resultado, erroresSintaxis } = await ejecutarImportacion(
      contenido,
      servicio,
      { seco },
    );
    const errores = [...erroresSintaxis, ...resultado.errores];

    if (errores.length > 0) {
      process.stderr.write(
        `Importación abortada: ${errores.length} error(es). No se escribió nada.\n`,
      );
      for (const error of errores) {
        process.stderr.write(
          `  Línea ${error.linea} [${error.campo}]: ${error.mensaje}\n`,
        );
      }
      process.exitCode = 1;
      return;
    }

    if (seco) {
      process.stdout.write(
        `Dry-run: ${resultado.validas} fila(s) válida(s); no se escribió nada.\n`,
      );
      return;
    }

    process.stdout.write(
      `Importación completada: ${resultado.insertados} insertada(s), ${resultado.existentes} existente(s).\n`,
    );
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  ejecutarCli().catch((error: unknown) => {
    process.stderr.write(
      `Error inesperado al importar: ${
        error instanceof Error ? error.message : String(error)
      }\n`,
    );
    process.exitCode = 1;
  });
}
