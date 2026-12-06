import { fireEvent, render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { Cabecera } from '../cabecera';
import { Insignia } from '../insignia';
import { ProgresoPasos } from '../progreso-pasos';

describe('Cabecera', () => {
  it('expone el título como encabezado y el volver como botón', async () => {
    const onVolver = jest.fn();
    await render(<Cabecera eyebrow="Itinerario" onVolver={onVolver} titulo="Crear itinerario" />);

    expect(screen.getByRole('header', { name: 'Crear itinerario' })).toBeOnTheScreen();
    expect(screen.getByText('Itinerario')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: cadenas.comun.volver }));
    expect(onVolver).toHaveBeenCalledTimes(1);
  });
});

describe('Insignia', () => {
  it('muestra la etiqueta sin ser un botón', async () => {
    await render(<Insignia etiqueta="4 paradas" tono="verde" />);

    expect(screen.getByText('4 paradas')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('ProgresoPasos', () => {
  it('anuncia el paso activo con su posición y su nombre', async () => {
    await render(<ProgresoPasos actual={1} pasos={['Viaje', 'Intereses', 'Logística', 'Resumen']} />);

    expect(
      screen.getByLabelText(`${cadenas.comun.paso} 2 ${cadenas.comun.de} 4: Intereses`),
    ).toBeOnTheScreen();
    expect(screen.getByText('Logística')).toBeOnTheScreen();
  });
});
