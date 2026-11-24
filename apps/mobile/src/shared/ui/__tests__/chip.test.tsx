import { fireEvent, render, screen } from '@testing-library/react-native';

import { Chip } from '../chip';

describe('Chip', () => {
  it('anuncia el estado seleccionado y lo refuerza con un icono', async () => {
    await render(<Chip etiqueta="Cafés" seleccionado onPress={jest.fn()} />);

    const chip = screen.getByRole('button', { name: 'Cafés' });
    expect(chip.props.accessibilityState).toMatchObject({ selected: true, disabled: false });
    expect(chip).toBeOnTheScreen();
  });

  it('llama a onPress al tocarlo', async () => {
    const onPress = jest.fn();
    await render(<Chip etiqueta="Miradores" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Miradores' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('deshabilitado no dispara el toque', async () => {
    const onPress = jest.fn();
    await render(<Chip etiqueta="Próximamente" onPress={onPress} deshabilitado />);

    const chip = screen.getByRole('button', { name: 'Próximamente' });
    expect(chip.props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.press(chip);
    expect(onPress).not.toHaveBeenCalled();
  });
});
