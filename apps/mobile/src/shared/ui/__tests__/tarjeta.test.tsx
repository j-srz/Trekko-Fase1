import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Tarjeta } from '../tarjeta';

describe('Tarjeta', () => {
  it('muestra su contenido y no secuestra el foco si no tiene etiqueta', async () => {
    await render(
      <Tarjeta>
        <Text>Contenido de la tarjeta</Text>
      </Tarjeta>,
    );

    expect(screen.getByText('Contenido de la tarjeta')).toBeOnTheScreen();
    expect(screen.queryByRole('summary')).toBeNull();
  });

  it('se anuncia como un solo elemento cuando recibe etiqueta', async () => {
    await render(
      <Tarjeta accessibilityLabel="Ruta Centro Histórico">
        <Text>Detalle</Text>
      </Tarjeta>,
    );

    expect(screen.getByRole('summary', { name: 'Ruta Centro Histórico' })).toBeOnTheScreen();
  });
});
