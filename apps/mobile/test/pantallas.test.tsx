import { render, screen } from '@testing-library/react-native';

import { PESTANAS } from '../app/(tabs)/_layout';
import PantallaGrupos from '../app/(tabs)/grupos';
import PantallaInicio from '../app/(tabs)/inicio';
import PantallaMapa from '../app/(tabs)/mapa';
import PantallaPerfil from '../app/(tabs)/perfil';
import { cadenas } from '../src/core/i18n/es';

describe('pestañas', () => {
  it('están en el orden obligatorio Inicio, Grupos, Mapa, Perfil', () => {
    expect(PESTANAS.map((pestana) => pestana.nombre)).toEqual([
      'inicio',
      'grupos',
      'mapa',
      'perfil',
    ]);
    expect(PESTANAS.map((pestana) => pestana.etiqueta)).toEqual([
      cadenas.pestanas.inicio,
      cadenas.pestanas.grupos,
      cadenas.pestanas.mapa,
      cadenas.pestanas.perfil,
    ]);
  });

  it.each([
    ['inicio', PantallaInicio, cadenas.pestanas.inicio, cadenas.inicio.buscadorEtiqueta],
    ['grupos', PantallaGrupos, cadenas.pestanas.grupos, cadenas.grupos.mensaje],
    ['mapa', PantallaMapa, cadenas.pestanas.mapa, cadenas.mapa.ubicacion.titulo],
    ['perfil', PantallaPerfil, cadenas.pestanas.perfil, cadenas.perfil.mensaje],
  ])('la pantalla %s muestra título y contenido sin textos literales', async (
    _nombre,
    Pantalla,
    titulo,
    textoVisible,
  ) => {
    await render(<Pantalla />);

    expect(screen.getByRole('header', { name: titulo })).toBeOnTheScreen();
    expect(screen.getByText(textoVisible)).toBeOnTheScreen();
  });
});
