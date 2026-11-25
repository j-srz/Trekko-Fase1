import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { cadenas } from '@/core/i18n/es';

import { TESTID } from '../../types';
import { BotonesContacto } from '../BotonesContacto';

describe('BotonesContacto (FRONT-04 tarea 5)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('abre WhatsApp y la llamada con los enlaces correctos', async () => {
    const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(
      <BotonesContacto
        enlaces={{
          whatsapp: 'https://wa.me/523312345678',
          llamada: 'tel:+523312345678',
        }}
      />,
    );

    await fireEvent.press(screen.getByTestId(TESTID.botonWhatsapp));
    await waitFor(() =>
      expect(abrir).toHaveBeenCalledWith('https://wa.me/523312345678'),
    );

    await fireEvent.press(screen.getByTestId(TESTID.botonLlamar));
    await waitFor(() => expect(abrir).toHaveBeenCalledWith('tel:+523312345678'));
  });

  it('oculta los botones si falta el dato', async () => {
    await render(<BotonesContacto enlaces={{}} />);

    expect(screen.queryByTestId(TESTID.botonWhatsapp)).toBeNull();
    expect(screen.queryByTestId(TESTID.botonLlamar)).toBeNull();
  });

  it('avisa con texto si el dispositivo no puede abrir el enlace', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('sin app'));
    await render(<BotonesContacto enlaces={{ llamada: 'tel:+523312345678' }} />);

    await fireEvent.press(screen.getByTestId(TESTID.botonLlamar));

    await waitFor(() =>
      expect(screen.getByText(cadenas.catalogo.errorAlAbrirEnlace)).toBeOnTheScreen(),
    );
  });
});
