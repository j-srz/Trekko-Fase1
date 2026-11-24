import { fireEvent, render, screen } from '@testing-library/react-native';

import { Campo } from '../campo';

describe('Campo', () => {
  it('asocia la etiqueta al input y permite escribir', async () => {
    const onChangeText = jest.fn();
    await render(<Campo etiqueta="Correo" valor="" onChangeText={onChangeText} />);

    const campo = screen.getByLabelText('Correo');
    await fireEvent.changeText(campo, 'hola@trekko.mx');

    expect(onChangeText).toHaveBeenCalledWith('hola@trekko.mx');
  });

  it('muestra el error con texto, no solo con color', async () => {
    await render(
      <Campo etiqueta="Correo" valor="mal" onChangeText={jest.fn()} error="Correo inválido" />,
    );

    expect(screen.getByText(/Correo inválido/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Correo').props.accessibilityHint).toBe('Correo inválido');
  });

  it('usa la ayuda como pista accesible cuando no hay error', async () => {
    await render(
      <Campo
        etiqueta="Contraseña"
        valor=""
        onChangeText={jest.fn()}
        ayuda="Mínimo 8 caracteres"
        seguro
      />,
    );

    const campo = screen.getByLabelText('Contraseña');
    expect(campo.props.accessibilityHint).toBe('Mínimo 8 caracteres');
    expect(campo.props.secureTextEntry).toBe(true);
  });
});
