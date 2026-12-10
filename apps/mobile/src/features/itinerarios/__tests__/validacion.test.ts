import {
  construirParametros,
  esFechaCalendario,
  fechaLocalHoy,
  parsearNumero,
  validarFormulario,
  VALORES_INICIALES,
} from '../validacion';
import type { ValoresFormulario } from '../types';

function valores(parcial: Partial<ValoresFormulario> = {}): ValoresFormulario {
  return {
    ...VALORES_INICIALES,
    municipioId: 1,
    fecha: '2026-12-01',
    ...parcial,
  };
}

describe('validación de itinerarios (FRONT-06)', () => {
  it('acepta un formulario completo y construye el payload de E-12', () => {
    const errores = validarFormulario(valores(), '2026-11-29');
    expect(errores).toEqual({});

    const parametros = construirParametros(
      valores({ intereses: ['atractivo'], presupuestoMxn: '1500.50' }),
    );
    expect(parametros).toEqual({
      municipioId: 1,
      fecha: '2026-12-01',
      duracionHoras: 4,
      presupuestoMxn: 1500.5,
      intereses: ['atractivo'],
      ambiente: 'combinado',
      medioTransporte: 'auto',
      incluirHospedaje: false,
      permitirDividirDias: false,
      horaInicio: '09:00',
    });
  });

  it('rechaza municipio vacío, fecha pasada, duración y presupuesto inválidos', () => {
    const errores = validarFormulario(
      valores({
        municipioId: null,
        fecha: '2026-11-28',
        duracionHoras: '15',
        presupuestoMxn: '0',
      }),
      '2026-11-29',
    );

    expect(errores.municipioId).toBeDefined();
    expect(errores.fecha).toBeDefined();
    expect(errores.duracionHoras).toBeDefined();
    expect(errores.presupuestoMxn).toBeDefined();
  });

  it('rechaza fechas con formato inválido o inexistentes', () => {
    expect(esFechaCalendario('2026-12-01')).toBe(true);
    expect(esFechaCalendario('2026-02-30')).toBe(false);
    expect(esFechaCalendario('01/12/2026')).toBe(false);
  });

  it('convierte números con coma decimal', () => {
    expect(parsearNumero('1500,50')).toBe(1500.5);
    expect(parsearNumero('')).toBeNull();
    expect(parsearNumero('abc')).toBeNull();
  });

  it('usa la fecha local del dispositivo, no UTC', () => {
    const fecha = fechaLocalHoy(new Date(2026, 10, 29, 23, 30));
    expect(fecha).toBe('2026-11-29');
  });
});
