import { render, screen } from '@testing-library/react-native';

import { SinFoto } from '../sin-foto';

describe('SinFoto (DESIGN.md §6.7, rediseño)', () => {
  it('muestra la etiqueta de la categoría cuando no hay fotografía', async () => {
    await render(<SinFoto etiqueta="Restaurantes" icono="restaurant-outline" />);

    expect(screen.getByText('Restaurantes')).toBeOnTheScreen();
  });

  it('usa el tono neutro y expone su testID', async () => {
    await render(
      <SinFoto
        etiqueta="Guías"
        icono="people-outline"
        testID="placeholder-foto"
        tono="neutro"
      />,
    );

    expect(screen.getByTestId('placeholder-foto')).toBeOnTheScreen();
    expect(screen.getByText('Guías')).toBeOnTheScreen();
  });
});
