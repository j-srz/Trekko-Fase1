import { render, screen } from '@testing-library/react-native';

import { Icono } from '../icono';

describe('Icono decorativo (FRONT-07)', () => {
  it('se oculta al lector de pantalla porque siempre acompaña a un texto', async () => {
    await render(<Icono color="#000000" name="star" size={16} testID="icono" />);

    const icono = screen.getByTestId('icono', { includeHiddenElements: true });
    expect(icono.props.accessible).toBe(false);
    expect(icono.props.accessibilityElementsHidden).toBe(true);
    expect(icono.props.importantForAccessibility).toBe('no-hide-descendants');
  });
});
