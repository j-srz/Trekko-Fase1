import type { Horario } from '@trekko/contracts';
import {
  abreEnFecha,
  cabeVisita,
  diasCompatibles,
  fechaSiguiente,
  horaDeMinutos,
  minutosDeHora,
} from '../src';

const ABIERTO_24H: Horario = {
  lun: [['00:00', '24:00']],
  mar: [['00:00', '24:00']],
  mie: [['00:00', '24:00']],
  jue: [['00:00', '24:00']],
  vie: [['00:00', '24:00']],
  sab: [['00:00', '24:00']],
  dom: [['00:00', '24:00']],
};

const CIERRA_DOMINGO: Horario = {
  lun: [['09:00', '18:00']],
  mar: [['09:00', '18:00']],
  mie: [['09:00', '18:00']],
  jue: [['09:00', '18:00']],
  vie: [['09:00', '18:00']],
  sab: [['09:00', '14:00']],
  dom: [],
};

describe('itinerario-core — horarios y fechas', () => {
  it('convierte horas y suma días', () => {
    expect(minutosDeHora('09:00')).toBe(540);
    expect(minutosDeHora('24:00')).toBe(1440);
    expect(minutosDeHora('24:01')).toBeNull();
    expect(horaDeMinutos(540)).toBe('09:00');
    expect(horaDeMinutos(1440)).toBe('00:00');
    expect(fechaSiguiente('2026-11-30')).toBe('2026-12-01');
    expect(fechaSiguiente('2026-12-31')).toBe('2027-01-01');
  });

  it('detecta cierres por día y excepciones', () => {
    expect(abreEnFecha(CIERRA_DOMINGO, '2026-11-29')).toBe(false);
    expect(abreEnFecha(CIERRA_DOMINGO, '2026-11-28')).toBe(true);

    const conExcepcion: Horario = {
      ...CIERRA_DOMINGO,
      excepciones: { '2026-11-25': [['10:00', '12:00']] },
    };
    expect(abreEnFecha(conExcepcion, '2026-11-25')).toBe(true);
    expect(cabeVisita(conExcepcion, '2026-11-25', 11 * 60, 60)).toBe(true);
    expect(cabeVisita(conExcepcion, '2026-11-25', 11 * 60, 90)).toBe(false);
  });

  it('exige que la visita completa quepa en el intervalo', () => {
    expect(cabeVisita(CIERRA_DOMINGO, '2026-11-28', 13 * 60, 60)).toBe(true);
    expect(cabeVisita(CIERRA_DOMINGO, '2026-11-28', 13 * 60 + 30, 60)).toBe(false);
    expect(cabeVisita(CIERRA_DOMINGO, '2026-11-28', 8 * 60, 60)).toBe(false);
    expect(cabeVisita(ABIERTO_24H, '2026-11-29', 23 * 60, 60)).toBe(true);
  });

  it('calcula días compatibles entre varios horarios', () => {
    const dias = diasCompatibles([CIERRA_DOMINGO, ABIERTO_24H]);
    expect(dias.has('dom')).toBe(false);
    expect(dias.has('lun')).toBe(true);
  });

  it('trata un horario desconocido como no concluyente', () => {
    const desconocido = {} as never;
    expect(abreEnFecha(desconocido, '2026-11-29')).toBe(true);
    expect(cabeVisita(desconocido, '2026-11-29', 0, 1440)).toBe(true);
  });
});
