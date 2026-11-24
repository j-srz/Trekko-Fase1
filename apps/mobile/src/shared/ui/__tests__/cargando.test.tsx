import { render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { Cargando } from '../cargando';

describe('Cargando', () => {
  it('se anuncia como progreso con etiqueta', async () => {
    await render(<Cargando mensaje="Cargando rutas" />);

    const progreso = screen.getByRole('progressbar');
    expect(progreso.props.accessibilityLabel).toBe('Cargando rutas');
    expect(progreso).toBeOnTheScreen();
  });

  it('usa la cadena común por defecto', async () => {
    await render(<Cargando />);

    expect(screen.getByText(cadenas.comun.cargando)).toBeOnTheScreen();
  });
});
