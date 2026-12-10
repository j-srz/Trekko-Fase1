import 'reflect-metadata';
import 'dotenv/config';
import type { Horario } from '@trekko/contracts';
import { readFile } from 'node:fs/promises';
import { POI_BBOX_POR_DEFECTO } from '../config/env.schema';
import { dataSource } from '../database/data-source';
import { leerDestinosCsv } from '../database/seeds/destinos';
import {
  crearAdminCatalogoParaCli,
  type AdminCatalogoService,
  type ErrorImportacionPoi,
  type FilaImportacionPoi,
  type PoiBbox,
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

/** OLA-1: la tercera columna también puede ser `destino_slug` o `clave_inegi`. */
const COLUMNAS_REFERENCIA = ['municipio_clave', 'destino_slug', 'clave_inegi'] as const;

type ColumnaReferencia = (typeof COLUMNAS_REFERENCIA)[number];

function mapaReferencias(): {
  porDestino: Map<string, string>;
  porInegi: Map<string, string>;
} {
  const destinos = leerDestinosCsv();
  return {
    porDestino: new Map(destinos.map((destino) => [destino.slug, destino.municipioClave])),
    porInegi: new Map(destinos.map((destino) => [destino.claveInegi, destino.municipioClave])),
  };
}

function resolverMunicipio(
  valor: string,
  columna: ColumnaReferencia,
  mapa: ReturnType<typeof mapaReferencias>,
): string {
  if (columna === 'destino_slug') {
    return mapa.porDestino.get(valor) ?? valor;
  }
  if (columna === 'clave_inegi') {
    return mapa.porInegi.get(valor) ?? valor;
  }
  return valor;
}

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
  const columnaReferencia = encabezado[2] as ColumnaReferencia | undefined;
  const referenciaValida =
    columnaReferencia !== undefined &&
    COLUMNAS_REFERENCIA.includes(columnaReferencia);
  if (
    encabezado.length !== COLUMNAS_CSV.length ||
    !referenciaValida ||
    encabezado.some((campo, indice) => {
      if (indice === 2) {
        return false;
      }
      return campo !== COLUMNAS_CSV[indice];
    })
  ) {
    throw new Error(
      `Encabezado inválido. La tercera columna debe ser ${COLUMNAS_REFERENCIA.join(
        ' o ',
      )}; el resto: ${COLUMNAS_CSV.join(',')}.`,
    );
  }

  const referencias = mapaReferencias();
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
        municipioClave: resolverMunicipio(
          campos[2],
          columnaReferencia as ColumnaReferencia,
          referencias,
        ),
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

  // Se usa el DataSource directamente: `tsx` (esbuild) no emite la metadata de
  // decoradores que necesita el contenedor de Nest (decisión B0105-15).
  await dataSource.initialize();

  try {
    const servicio = crearAdminCatalogoParaCli(
      dataSource,
      cajaDesdeEntorno(),
    );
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
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

/** Caja geográfica del entorno, con los mismos valores por defecto del API. */
function cajaDesdeEntorno(): PoiBbox {
  const leer = (clave: string, defecto: number): number => {
    const crudo = process.env[clave];
    if (crudo === undefined || crudo.trim() === '') {
      return defecto;
    }
    const numero = Number(crudo);
    return Number.isFinite(numero) ? numero : defecto;
  };

  return {
    minLat: leer('POI_BBOX_MIN_LAT', POI_BBOX_POR_DEFECTO.minLat),
    minLng: leer('POI_BBOX_MIN_LNG', POI_BBOX_POR_DEFECTO.minLng),
    maxLat: leer('POI_BBOX_MAX_LAT', POI_BBOX_POR_DEFECTO.maxLat),
    maxLng: leer('POI_BBOX_MAX_LNG', POI_BBOX_POR_DEFECTO.maxLng),
  };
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
