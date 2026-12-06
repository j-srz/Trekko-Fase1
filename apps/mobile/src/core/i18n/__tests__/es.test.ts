import { cadenas, t, type ClaveCadena } from '../es';

describe('i18n es', () => {
  it('ordena las pestañas como exige la spec', () => {
    expect(Object.keys(cadenas.pestanas)).toEqual([
      'inicio',
      'directorio',
      'itinerario',
      'perfil',
      'mapa',
    ]);
  });

  it('resuelve claves anidadas', () => {
    expect(t('pestanas.inicio')).toBe('Inicio');
    expect(t('comun.reintentar')).toBe('Reintentar');
    expect(t('permisos.ubicacion')).toMatch(/solo mientras usas la app/);
  });

  it('no deja cadenas vacías', () => {
    const hojas: string[] = [];
    const recorrer = (nodo: unknown): void => {
      if (typeof nodo === 'string') {
        hojas.push(nodo);
      } else if (typeof nodo === 'object' && nodo !== null) {
        Object.values(nodo).forEach(recorrer);
      }
    };
    recorrer(cadenas);

    expect(hojas.length).toBeGreaterThan(10);
    hojas.forEach((hoja) => expect(hoja.trim()).not.toBe(''));
  });

  it('devuelve la clave si no existe (defensa en runtime)', () => {
    expect(t('no.existe' as ClaveCadena)).toBe('no.existe');
  });
});
