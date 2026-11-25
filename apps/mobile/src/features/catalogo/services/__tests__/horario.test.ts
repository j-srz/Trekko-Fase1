import type { Horario, RangoHorario } from '@trekko/contracts';

import { estadoDeHorario, estaAbierto, ORDEN_DIAS } from '../horario';

const ABIERTO: RangoHorario[] = [['09:00', '18:00']];
const CERRADO: RangoHorario[] = [];
const TODO_EL_DIA: RangoHorario[] = [['00:00', '24:00']];

function horario(parcial: Partial<Horario>): Horario {
  return {
    lun: CERRADO,
    mar: CERRADO,
    mie: CERRADO,
    jue: CERRADO,
    vie: CERRADO,
    sab: CERRADO,
    dom: CERRADO,
    ...parcial,
  };
}

/** Instante a partir de fecha y hora LOCALES de America/Mexico_City (UTC−6). */
function local(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00-06:00`);
}

describe('horario del cliente (FRONT-04 tarea 3)', () => {
  it('devuelve null para un horario vacío o desconocido', () => {
    expect(estaAbierto({} as Horario, local('2026-11-23', '10:00'))).toBeNull();
    expect(estaAbierto(undefined, local('2026-11-23', '10:00'))).toBeNull();
    expect(estaAbierto(null, local('2026-11-23', '10:00'))).toBeNull();
  });

  it('respeta un día cerrado (domingo) y usa el día local correcto', () => {
    const h = horario({ lun: ABIERTO, dom: CERRADO });
    expect(estaAbierto(h, local('2026-11-23', '10:00'))).toBe(true); // lunes
    expect(estaAbierto(h, local('2026-11-22', '10:00'))).toBe(false); // domingo
  });

  it('abre 24 h con [00:00, 24:00]', () => {
    const h = horario({
      lun: TODO_EL_DIA,
      mar: TODO_EL_DIA,
      mie: TODO_EL_DIA,
      jue: TODO_EL_DIA,
      vie: TODO_EL_DIA,
      sab: TODO_EL_DIA,
      dom: TODO_EL_DIA,
    });
    expect(estaAbierto(h, local('2026-11-23', '00:00'))).toBe(true);
    expect(estaAbierto(h, local('2026-11-22', '23:59'))).toBe(true);
    expect(estaAbierto(h, local('2026-11-23', '12:34'))).toBe(true);
  });

  it('interpreta las horas en America/Mexico_City, no en UTC', () => {
    const h = horario({ lun: [['09:00', '18:00']] });
    // 14:00Z = 08:00 local (cerrado); 16:00Z = 10:00 local (abierto).
    expect(estaAbierto(h, new Date('2026-11-23T14:00:00.000Z'))).toBe(false);
    expect(estaAbierto(h, new Date('2026-11-23T16:00:00.000Z'))).toBe(true);
  });

  it('aplica [abre, cierra): límites exactos', () => {
    const h = horario({ lun: [['09:00', '18:00']] });
    expect(estaAbierto(h, local('2026-11-23', '08:59'))).toBe(false);
    expect(estaAbierto(h, local('2026-11-23', '09:00'))).toBe(true);
    expect(estaAbierto(h, local('2026-11-23', '17:59'))).toBe(true);
    expect(estaAbierto(h, local('2026-11-23', '18:00'))).toBe(false);
  });

  it('cruza medianoche cuando cierra < abre (la madrugada es del día anterior)', () => {
    const h = horario({ lun: [['20:00', '02:00']] });
    expect(estaAbierto(h, local('2026-11-23', '19:59'))).toBe(false);
    expect(estaAbierto(h, local('2026-11-23', '20:00'))).toBe(true);
    expect(estaAbierto(h, local('2026-11-23', '23:59'))).toBe(true);
    // 01:00 del martes sigue siendo el turno del lunes.
    expect(estaAbierto(h, local('2026-11-24', '01:00'))).toBe(true);
    expect(estaAbierto(h, local('2026-11-24', '02:00'))).toBe(false);
    expect(estaAbierto(h, local('2026-11-24', '03:00'))).toBe(false);
  });

  it('aplica excepciones por fecha local antes que el día de la semana', () => {
    const h = horario({
      mar: ABIERTO,
      dom: CERRADO,
      excepciones: {
        '2026-11-24': CERRADO, // feriado en martes
        '2026-11-22': ABIERTO, // apertura especial en domingo
      },
    });

    expect(estaAbierto(h, local('2026-11-24', '10:00'))).toBe(false);
    expect(estaAbierto(h, local('2026-11-22', '10:00'))).toBe(true);
    expect(estaAbierto(h, local('2026-11-22', '18:00'))).toBe(false);
    expect(estaAbierto(h, local('2026-12-01', '10:00'))).toBe(true);
  });

  it('una excepción para la fecha reemplaza también la madrugada', () => {
    const h = horario({
      lun: [['20:00', '02:00']],
      excepciones: { '2026-11-24': CERRADO },
    });
    expect(estaAbierto(h, local('2026-11-24', '01:00'))).toBe(false);
  });

  it('un día ausente con horario conocido se considera cerrado', () => {
    const h = horario({ lun: ABIERTO });
    expect(estaAbierto(h, local('2026-11-24', '10:00'))).toBe(false);
  });

  it('ignora intervalos con formato inválido o vacíos (cierra = abre)', () => {
    const h = horario({ lun: [['25:00', '26:00'], ['09:00', '09:00']] });
    expect(estaAbierto(h, local('2026-11-23', '10:00'))).toBe(false);
  });

  it('devuelve null con una fecha inválida', () => {
    expect(estaAbierto(horario({ lun: ABIERTO }), new Date('no-es-fecha'))).toBeNull();
  });

  it('traduce el resultado a estado de UI', () => {
    const h = horario({ lun: ABIERTO });
    expect(estadoDeHorario(h, local('2026-11-23', '10:00'))).toBe('abierto');
    expect(estadoDeHorario(h, local('2026-11-23', '20:00'))).toBe('cerrado');
    expect(estadoDeHorario(null, local('2026-11-23', '10:00'))).toBe('desconocido');
  });

  it('expone los siete días en orden de presentación', () => {
    expect(ORDEN_DIAS).toEqual(['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']);
  });
});
