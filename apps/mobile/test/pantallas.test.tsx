import { render, screen } from '@testing-library/react-native';

import { PESTANAS } from '../app/(tabs)/_layout';
import PantallaDirectorio from '../app/(tabs)/directorio';
import PantallaInicio from '../app/(tabs)/inicio';
import PantallaPerfil from '../app/(tabs)/perfil';
import { cadenas } from '../src/core/i18n/es';

describe('pestañas', () => {
  it('están en el orden del diseño UI-01: Inicio, Directorio, Itinerario, Cuenta', () => {
    expect(PESTANAS.map((pestana) => pestana.nombre)).toEqual([
      'inicio',
      'directorio',
      'itinerario',
      'perfil',
    ]);
    expect(PESTANAS.map((pestana) => pestana.etiqueta)).toEqual([
      cadenas.pestanas.inicio,
      cadenas.pestanas.directorio,
      cadenas.pestanas.itinerario,
      cadenas.pestanas.perfil,
    ]);
  });

  it.each([
    ['inicio', PantallaInicio, cadenas.pestanas.inicio, cadenas.inicio.buscadorEtiqueta],
    ['directorio', PantallaDirectorio, cadenas.pestanas.directorio, cadenas.directorio.subtitulo],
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
