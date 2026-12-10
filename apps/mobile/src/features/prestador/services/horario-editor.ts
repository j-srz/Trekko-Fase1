/**
 * Conversión entre el editor de horario de 7 días y el `Horario` del contrato.
 *
 * Las horas se guardan tal cual (`HH:mm`) y se interpretan en
 * America/Mexico_City al mostrarlas (igual que `HorarioService` del API). El
 * editor no convierte zonas horarias.
 */
import type { Horario, RangoHorario } from '@trekko/contracts';

import { DIAS_HORARIO, type HorarioEditor } from '../types';

const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

export const HORA_APERTURA_INICIAL = '09:00';
export const HORA_CIERRE_INICIAL = '18:00';

export function horarioEditorVacio(): HorarioEditor {
  const editor = {} as HorarioEditor;
  for (const dia of DIAS_HORARIO) {
    editor[dia] = {
      abierto: false,
      apertura: HORA_APERTURA_INICIAL,
      cierre: HORA_CIERRE_INICIAL,
    };
  }
  return editor;
}

export function horarioAEditor(horario: Horario | null): HorarioEditor {
  const editor = horarioEditorVacio();
  if (horario === null) {
    return editor;
  }
  for (const dia of DIAS_HORARIO) {
    const rangos = horario[dia];
    const primero = rangos[0];
    if (primero !== undefined) {
      editor[dia] = { abierto: true, apertura: primero[0], cierre: primero[1] };
    }
  }
  return editor;
}

export function esHoraValida(hora: string): boolean {
  return hora === '24:00' || HORA_VALIDA.test(hora.trim());
}

/** Día abierto con horas válidas; los días cerrados no validan horas. */
export function editorHorarioValido(editor: HorarioEditor): boolean {
  return DIAS_HORARIO.every((dia) => {
    const valor = editor[dia];
    if (!valor.abierto) {
      return true;
    }
    return esHoraValida(valor.apertura) && esHoraValida(valor.cierre);
  });
}

export function editorAHorario(editor: HorarioEditor): Horario {
  const horario = {} as Horario;
  for (const dia of DIAS_HORARIO) {
    const valor = editor[dia];
    const rangos: RangoHorario[] =
      valor.abierto && esHoraValida(valor.apertura) && esHoraValida(valor.cierre)
        ? [[valor.apertura.trim(), valor.cierre.trim()]]
        : [];
    horario[dia] = rangos;
  }
  return horario;
}
