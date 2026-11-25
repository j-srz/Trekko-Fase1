import { fireEvent, render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { crearPoiVista } from '../../../../../test/helpers/fakes-catalogo';
import { TESTID } from '../../types';
import { HojaPoi } from '../HojaPoi';

const POI = {
  ...crearPoiVista({
    id: 'cafe',
    nombre: 'Café Central',
    categoria: { id: 1, slug: 'restaurante', nombre: 'Restaurantes' },
    costoPromedio: 120,
    destacado: true,
    enlaces: {
      whatsapp: 'https://wa.me/521234567890',
      llamada: 'tel:+521234567890',
    },
    horario: null,
  }),
  distanciaM: 850,
};

const AHORA = new Date('2026-11-24T12:00:00.000Z');

describe('HojaPoi (FRONT-05 tarea 5)', () => {
  it('muestra nombre, estado, costo, distancia y contacto directo', async () => {
    await render(
      <HojaPoi ahora={AHORA} onCerrar={jest.fn()} onVerFicha={jest.fn()} poi={POI} />,
    );

    expect(screen.getByText('Café Central')).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.estado.desconocido)).toBeOnTheScreen();
    expect(screen.getByText('120 pesos')).toBeOnTheScreen();
    expect(screen.getByText('A 850 m')).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.destacado)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.contacto.whatsapp)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.contacto.llamar)).toBeOnTheScreen();
  });

  it('sin ubicación real no muestra distancia', async () => {
    await render(
      <HojaPoi
        ahora={AHORA}
        onCerrar={jest.fn()}
        onVerFicha={jest.fn()}
        poi={{ ...POI, distanciaM: null }}
      />,
    );

    expect(screen.queryByText(/^A /)).toBeNull();
  });

  it('cierra y abre la ficha', async () => {
    const onCerrar = jest.fn();
    const onVerFicha = jest.fn();
    await render(
      <HojaPoi
        ahora={AHORA}
        onCerrar={onCerrar}
        onVerFicha={onVerFicha}
        poi={POI}
      />,
    );

    await fireEvent.press(screen.getByTestId(TESTID.hojaCerrar));
    expect(onCerrar).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId(TESTID.hojaVerFicha));
    expect(onVerFicha).toHaveBeenCalledWith(POI);
  });

  it('no renderiza nada sin POI seleccionado', async () => {
    await render(
      <HojaPoi ahora={AHORA} onCerrar={jest.fn()} onVerFicha={jest.fn()} poi={null} />,
    );

    expect(screen.queryByTestId(TESTID.hoja)).toBeNull();
  });
});
