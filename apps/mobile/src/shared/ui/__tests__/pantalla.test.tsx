import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Pantalla } from '../pantalla';

describe('Pantalla', () => {
  it('anuncia el título como encabezado y muestra el contenido', async () => {
    await render(
      <Pantalla titulo="Explorar">
        <Text>Contenido de la pantalla</Text>
      </Pantalla>,
    );

    expect(screen.getByRole('header', { name: 'Explorar' })).toBeOnTheScreen();
    expect(screen.getByText('Contenido de la pantalla')).toBeOnTheScreen();
  });

  it('permite contenido con scroll', async () => {
    await render(
      <Pantalla conScroll>
        <Text>Lista larga</Text>
      </Pantalla>,
    );

    expect(screen.getByText('Lista larga')).toBeOnTheScreen();
    expect(screen.queryByRole('header')).toBeNull();
  });

  it('respeta el tamaño de fuente del sistema', async () => {
    await render(
      <Pantalla titulo="Accesible">
        <Text>x</Text>
      </Pantalla>,
    );

    const titulo = screen.getByRole('header', { name: 'Accesible' });
    expect(titulo.props.allowFontScaling).toBe(true);
  });
});
