import type { Horario } from '@trekko/contracts';
import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'] as const;

/** Hora de apertura: 00:00–23:59. */
const HORA_INICIO = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Hora de cierre: 00:00–24:00 (24:00 solo como cierre). */
const HORA_FIN = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;
const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function validarRangos(
  valor: unknown,
  ruta: string,
  errores: string[],
): void {
  if (!Array.isArray(valor)) {
    errores.push(`${ruta} debe ser un arreglo de rangos [apertura, cierre].`);
    return;
  }

  valor.forEach((rango, indice) => {
    if (!Array.isArray(rango) || rango.length !== 2) {
      errores.push(`${ruta}[${indice}] debe ser [apertura, cierre].`);
      return;
    }

    const [inicio, fin] = rango as unknown[];
    if (typeof inicio !== 'string' || !HORA_INICIO.test(inicio)) {
      errores.push(
        `${ruta}[${indice}] apertura debe ser una hora HH:mm (00:00–23:59).`,
      );
    }
    if (typeof fin !== 'string' || !HORA_FIN.test(fin)) {
      errores.push(
        `${ruta}[${indice}] cierre debe ser una hora HH:mm (00:00–24:00).`,
      );
    }
    if (inicio === fin && inicio !== '00:00') {
      errores.push(`${ruta}[${indice}] apertura y cierre no pueden ser iguales.`);
    }
  });
}

/**
 * Valida el JSON de horario del contrato (CONTRATO_API_REST §4.2).
 * `{}` se acepta como “horario desconocido” (mismo criterio que el catálogo
 * público, B0103-10). Cualquier objeto parcial se rechaza.
 */
export function validarHorario(valor: unknown): string[] {
  if (valor === undefined || valor === null) {
    return ['horario es obligatorio.'];
  }
  if (typeof valor !== 'object' || Array.isArray(valor)) {
    return ['horario debe ser un objeto.'];
  }

  const objeto = valor as Record<string, unknown>;
  const claves = Object.keys(objeto);
  if (claves.length === 0) {
    return [];
  }

  const errores: string[] = [];
  const permitidas = new Set<string>([...DIAS, 'excepciones']);

  for (const clave of claves) {
    if (!permitidas.has(clave)) {
      errores.push(`horario.${clave} no es un día válido.`);
    }
  }

  for (const dia of DIAS) {
    if (!(dia in objeto)) {
      errores.push(`horario.${dia} es obligatorio.`);
      continue;
    }
    validarRangos(objeto[dia], `horario.${dia}`, errores);
  }

  const excepciones = objeto.excepciones;
  if (excepciones !== undefined) {
    if (
      typeof excepciones !== 'object' ||
      excepciones === null ||
      Array.isArray(excepciones)
    ) {
      errores.push('horario.excepciones debe ser un objeto por fecha.');
    } else {
      for (const [fecha, rangos] of Object.entries(
        excepciones as Record<string, unknown>,
      )) {
        if (!FECHA.test(fecha)) {
          errores.push(
            `horario.excepciones.${fecha} debe usar una fecha YYYY-MM-DD.`,
          );
          continue;
        }
        validarRangos(rangos, `horario.excepciones.${fecha}`, errores);
      }
    }
  }

  return errores;
}

/** Integra `validarHorario` con el ValidationPipe de Nest. */
@ValidatorConstraint({ name: 'horarioValido', async: false })
export class HorarioValidoConstraint implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    return validarHorario(valor).length === 0;
  }

  defaultMessage(args: ValidationArguments): string {
    return validarHorario(args.value)[0] ?? 'horario inválido.';
  }
}

/** Tipo auxiliar para documentar que un `{}` es un horario desconocido. */
export type HorarioConocido = Horario;
