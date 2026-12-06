import { fireEvent, render, screen } from '@testing-library/react-native';

import { crearPoiVista } from '../../../../../test/helpers/fakes-catalogo';
import { PoiFila } from '../PoiFila';

describe('PoiFila', () => {
  const poi = crearPoiVista({
    id: 'mirador',
    nombre: 'Mirador de la presa',
    puntuacionVisible: 4.5,
    categoria: { id: 3, slug: 'atractivo', nombre: 'Cultura' },
  });

  it('se anuncia como un solo botón con nombre y costo', async () => {
    const onPress = jest.fn();
    await render(<PoiFila onPress={onPress} poi={poi} />);

    const fila = screen.getByRole('button', { name: new RegExp(poi.nombre) });
    expect(fila).toBeOnTheScreen();

    await fireEvent.press(fila);
    expect(onPress).toHaveBeenCalledWith('mirador');
  });

  it('muestra la puntuación con un decimal cuando existe', async () => {
    await render(<PoiFila onPress={jest.fn()} poi={poi} />);

    expect(screen.getByText('4.5')).toBeOnTheScreen();
  });

  it('omite la puntuación si todavía no hay reseñas visibles', async () => {
    await render(
      <PoiFila onPress={jest.fn()} poi={crearPoiVista({ id: 'nuevo', puntuacionVisible: null })} />,
    );

    expect(screen.queryByText(/^\d\.\d$/)).toBeNull();
  });
});
