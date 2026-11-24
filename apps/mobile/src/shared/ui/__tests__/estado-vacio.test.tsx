import { render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { EstadoVacio } from '../estado-vacio';

describe('EstadoVacio', () => {
  it('usa las cadenas comunes por defecto', async () => {
    await render(<EstadoVacio />);

    expect(screen.getByText(cadenas.comun.vacio)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.comun.vacioDetalle)).toBeOnTheScreen();
  });

  it('acepta título y mensaje personalizados', async () => {
    await render(
      <EstadoVacio titulo="Sin rutas guardadas" mensaje="Guarda una ruta para verla aquí." />,
    );

    expect(screen.getByText('Sin rutas guardadas')).toBeOnTheScreen();
    expect(screen.getByText('Guarda una ruta para verla aquí.')).toBeOnTheScreen();
  });
});
