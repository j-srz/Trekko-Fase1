import { fechaHoy, ZONA_HORARIA_ANFITRIONES } from '../fechas-suscripcion';

describe('fechas-suscripcion', () => {
  it('usa la fecha local de Aguascalientes, no la de UTC', () => {
    // 05:30 UTC = 23:30 del día anterior en America/Mexico_City (UTC-6).
    expect(
      fechaHoy(ZONA_HORARIA_ANFITRIONES, new Date('2026-01-01T05:30:00Z')),
    ).toBe('2025-12-31');
    expect(
      fechaHoy(ZONA_HORARIA_ANFITRIONES, new Date('2026-01-01T07:00:00Z')),
    ).toBe('2026-01-01');
  });

  it('devuelve el formato YYYY-MM-DD', () => {
    expect(fechaHoy()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
