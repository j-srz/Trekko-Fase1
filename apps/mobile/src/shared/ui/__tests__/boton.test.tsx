import { fireEvent, render, screen } from '@testing-library/react-native';

import { Boton } from '../boton';

describe('Boton', () => {
  it('expone etiqueta, rol de botón y estado habilitado', async () => {
    await render(<Boton etiqueta="Continuar" onPress={jest.fn()} />);

    const boton = screen.getByRole('button', { name: 'Continuar' });
    expect(boton).toBeOnTheScreen();
    expect(boton.props.accessibilityState).toMatchObject({ disabled: false, busy: false });
  });

  it('llama a onPress al tocarlo', async () => {
    const onPress = jest.fn();
    await render(<Boton etiqueta="Continuar" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('con cargando deshabilita el toque y anuncia busy', async () => {
    const onPress = jest.fn();
    await render(<Boton etiqueta="Enviando" onPress={onPress} cargando />);

    const boton = screen.getByRole('button', { name: 'Enviando' });
    expect(boton.props.accessibilityState).toMatchObject({ disabled: true, busy: true });

    await fireEvent.press(boton);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('respeta la variante de texto y el estado deshabilitado', async () => {
    const onPress = jest.fn();
    await render(
      <Boton etiqueta="Cancelar" onPress={onPress} variante="texto" deshabilitado />,
    );

    const boton = screen.getByRole('button', { name: 'Cancelar' });
    expect(boton.props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.press(boton);
    expect(onPress).not.toHaveBeenCalled();
  });
});
