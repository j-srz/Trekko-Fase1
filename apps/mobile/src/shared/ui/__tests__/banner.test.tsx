import { fireEvent, render, screen } from '@testing-library/react-native';

import { Banner } from '../banner';

describe('Banner', () => {
  it('comunica el error con texto e icono y rol de alerta', async () => {
    await render(
      <Banner
        tipo="error"
        titulo="Sin conexión"
        mensaje="Revisa tu red para continuar."
        etiquetaReintentar="Reintentar"
        onReintentar={jest.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toBeOnTheScreen();
    expect(screen.getByText('Sin conexión')).toBeOnTheScreen();
    expect(screen.getByText('Revisa tu red para continuar.')).toBeOnTheScreen();
  });

  it('permite reintentar cuando se entrega el manejador', async () => {
    const onReintentar = jest.fn();
    await render(
      <Banner
        tipo="aviso"
        titulo="Modo sin conexión"
        mensaje="Verás datos guardados."
        etiquetaReintentar="Reintentar"
        onReintentar={onReintentar}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onReintentar).toHaveBeenCalledTimes(1);
  });

  it('no muestra botón si no hay acción', async () => {
    await render(<Banner tipo="aviso" titulo="Aviso" mensaje="Sin acción disponible." />);

    expect(screen.queryByRole('button')).toBeNull();
  });
});
