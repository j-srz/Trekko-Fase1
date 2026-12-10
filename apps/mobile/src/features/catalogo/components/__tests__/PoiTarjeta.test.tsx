import { fireEvent, render, screen } from '@testing-library/react-native';

import { cadenas } from '@/core/i18n/es';

import { crearPoiVista } from '../../../../../test/helpers/fakes-catalogo';
import { TESTID } from '../../types';
import { PoiTarjeta } from '../PoiTarjeta';

const AHORA = new Date('2026-11-23T16:00:00.000Z'); // lunes 10:00 en México

const FONDA = crearPoiVista({
  id: 'fonda',
  nombre: 'Fonda La Esquina',
  categoria: { id: 1, slug: 'comida', nombre: 'Restaurante' },
  costoPromedio: 120,
  horario: {
    lun: [['09:00', '18:00']],
    mar: [],
    mie: [],
    jue: [],
    vie: [],
    sab: [],
    dom: [],
  },
  puntuacionVisible: null,
  numResenas: 0,
});

describe('PoiTarjeta (FRONT-04 tarea 6)', () => {
  it('es un solo elemento accesible con etiqueta completa', async () => {
    const alPulsar = jest.fn();
    await render(<PoiTarjeta ahora={AHORA} onPress={alPulsar} poi={FONDA} />);

    const etiqueta = 'Fonda La Esquina, Restaurante, Abierto ahora, 120 pesos';
    expect(screen.getByRole('button', { name: etiqueta })).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.tarjeta).props.accessibilityLabel).toBe(etiqueta);

    await fireEvent.press(screen.getByRole('button', { name: etiqueta }));
    expect(alPulsar).toHaveBeenCalledWith('fonda');
  });

  it('nunca muestra calificación sin número de reseñas', async () => {
    await render(<PoiTarjeta ahora={AHORA} onPress={jest.fn()} poi={FONDA} />);

    expect(screen.queryByText(cadenas.catalogo.sinResenas)).toBeNull();
  });

  it('muestra la calificación en la esquina de la foto cuando existe', async () => {
    const calificada = crearPoiVista({ ...FONDA, puntuacionVisible: 4.5 });
    await render(<PoiTarjeta ahora={AHORA} onPress={jest.fn()} poi={calificada} />);

    expect(screen.getByText('4.5')).toBeOnTheScreen();
  });

  it('marca los datos de ejemplo (OLA-1)', async () => {
    const ejemplo = crearPoiVista({ ...FONDA, esEjemplo: true });
    await render(<PoiTarjeta ahora={AHORA} onPress={jest.fn()} poi={ejemplo} />);

    expect(screen.getByText(cadenas.catalogo.datosEjemplo)).toBeOnTheScreen();
  });

  it('anuncia "Horario no disponible" cuando aún no hay horario cacheado', async () => {
    const sinHorario = crearPoiVista({ nombre: 'Kiosco', categoria: { id: 2, slug: 'otro', nombre: 'Otro' } });
    await render(<PoiTarjeta ahora={AHORA} onPress={jest.fn()} poi={sinHorario} />);

    expect(screen.getByTestId(TESTID.tarjeta).props.accessibilityLabel).toContain(
      cadenas.catalogo.estado.desconocido,
    );
  });

  it('adjunta un snapshot de accesibilidad de la tarjeta', async () => {
    await render(<PoiTarjeta ahora={AHORA} onPress={jest.fn()} poi={FONDA} />);

    expect(screen.toJSON()).toMatchSnapshot();
  });
});
