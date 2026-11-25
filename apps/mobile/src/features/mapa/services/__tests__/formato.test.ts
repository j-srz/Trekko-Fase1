import { crearPoiVista } from '../../../../../test/helpers/fakes-catalogo';
import {
  etiquetaAccesiblePin,
  etiquetaCategoriaMapa,
  etiquetaGrupo,
  textoDistancia,
  textoRadio,
} from '../../formato';

describe('formato del mapa (FRONT-05)', () => {
  it('formatea metros y kilómetros', () => {
    expect(textoDistancia(0)).toBe('A 0 m');
    expect(textoDistancia(850)).toBe('A 850 m');
    expect(textoDistancia(1240)).toBe('A 1.2 km');
    expect(textoDistancia(25_400)).toBe('A 25 km');
    expect(textoDistancia(null)).toBeNull();
    expect(textoDistancia(Number.NaN)).toBeNull();
  });

  it('usa la etiqueta corta de la categoría y respeta las nuevas', () => {
    expect(etiquetaCategoriaMapa('restaurante', 'Restaurantes')).toBe('Comida');
    expect(etiquetaCategoriaMapa('nueva', 'Nueva categoría')).toBe('Nueva categoría');
  });

  it('etiqueta el grupo con singular y plural', () => {
    expect(etiquetaGrupo(1)).toBe('1 lugar en esta zona');
    expect(etiquetaGrupo(4)).toBe('4 lugares en esta zona');
  });

  it('texto del radio en km', () => {
    expect(textoRadio(1000)).toBe('1 km');
    expect(textoRadio(25000)).toBe('25 km');
  });

  it('la etiqueta accesible incluye categoría, destacado, estado y distancia', () => {
    const poi = {
      ...crearPoiVista({
        nombre: 'Museo',
        categoria: { id: 2, slug: 'atractivo', nombre: 'Atractivos y cultura' },
        destacado: true,
        horario: null,
      }),
      distanciaM: 850,
    };

    const etiqueta = etiquetaAccesiblePin(poi, 'desconocido');
    expect(etiqueta).toContain('Museo');
    expect(etiqueta).toContain('Atractivos y cultura');
    expect(etiqueta).toContain('Destacado');
    expect(etiqueta).toContain('Horario no disponible');
    expect(etiqueta).toContain('A 850 m');
  });
});
