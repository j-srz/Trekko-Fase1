import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { crearPoiVista } from '../../../../../test/helpers/fakes-catalogo';
import { TESTID, testIdPin, type PoiMapa } from '../../types';
import { MapaPois, mapaNativoDisponible } from '../MapaPois';

function poiMapa(parcial: Parameters<typeof crearPoiVista>[0] = {}): PoiMapa {
  return { ...crearPoiVista(parcial), distanciaM: null };
}

const CAFE = poiMapa({
  id: 'cafe',
  nombre: 'Café Central',
  categoria: { id: 1, slug: 'restaurante', nombre: 'Restaurantes' },
  ubicacion: { lat: 21.88, lng: -102.296 },
});

const MUSEO = poiMapa({
  id: 'museo',
  nombre: 'Museo de Arte',
  categoria: { id: 2, slug: 'atractivo', nombre: 'Atractivos y cultura' },
  ubicacion: { lat: 21.8801, lng: -102.2961 },
  destacado: true,
});

const LEJOS = poiMapa({
  id: 'lejos',
  nombre: 'Mirador',
  categoria: { id: 3, slug: 'aventura', nombre: 'Aventura' },
  ubicacion: { lat: 21.96, lng: -102.2 },
});

describe('MapaPois (FRONT-05 tareas 1 y 2)', () => {
  it('agrupa los pines cercanos y deja suelto el lejano', async () => {
    await render(
      <MapaPois
        centro={null}
        mostrarUbicacion={false}
        onPressPoi={jest.fn()}
        pois={[CAFE, MUSEO, LEJOS]}
      />,
    );

    expect(screen.getByTestId(TESTID.mapa)).toBeOnTheScreen();
    expect(screen.getByLabelText('2 lugares en esta zona')).toBeOnTheScreen();
    expect(screen.getByTestId(testIdPin('lejos'))).toBeOnTheScreen();
  });

  it('el pin es accesible: categoría, destacado y estado', async () => {
    await render(
      <MapaPois
        centro={null}
        mostrarUbicacion={false}
        onPressPoi={jest.fn()}
        pois={[LEJOS, MUSEO]}
      />,
    );

    const pin = screen.getByLabelText(/^Museo de Arte/);
    expect(pin.props.accessibilityLabel).toContain('Atractivos y cultura');
    expect(pin.props.accessibilityLabel).toContain('Destacado');
    expect(pin.props.accessibilityLabel).toContain('Horario no disponible');
  });

  it('al tocar un pin abre la hoja del POI (callback)', async () => {
    const onPressPoi = jest.fn();
    await render(
      <MapaPois
        centro={null}
        mostrarUbicacion={false}
        onPressPoi={onPressPoi}
        pois={[LEJOS]}
      />,
    );

    await fireEvent.press(screen.getByTestId(testIdPin('lejos')));
    expect(onPressPoi).toHaveBeenCalledWith(LEJOS);
  });

  it('al tocar un grupo acerca el mapa sin abrir una ficha', async () => {
    const onPressPoi = jest.fn();
    await render(
      <MapaPois
        centro={null}
        mostrarUbicacion={false}
        onPressPoi={onPressPoi}
        pois={[CAFE, MUSEO]}
      />,
    );

    const grupo = screen.getByLabelText('2 lugares en esta zona');
    await fireEvent.press(grupo);
    expect(onPressPoi).not.toHaveBeenCalled();
  });
});

describe('MapaPois sin clave de Google Maps (hotfix F0505-12)', () => {
  it('iOS monta Apple Maps aunque el build no traiga clave', () => {
    expect(mapaNativoDisponible('ios', false)).toBe(true);
  });

  it('Android exige la clave de Google Maps para montar el mapa', () => {
    expect(mapaNativoDisponible('android', false)).toBe(false);
    expect(mapaNativoDisponible('android', true)).toBe(true);
  });

  it('android sin clave muestra el aviso y no monta el MapView nativo', async () => {
    const original = Platform.OS;
    jest.replaceProperty(Platform, 'OS', 'android');
    try {
      await render(
        <MapaPois
          centro={null}
          mostrarUbicacion={false}
          onPressPoi={jest.fn()}
          pois={[CAFE]}
        />,
      );

      expect(screen.getByTestId(TESTID.mapaNoDisponible)).toBeOnTheScreen();
      expect(
        screen.getByText('El mapa no está disponible en este build'),
      ).toBeOnTheScreen();
      expect(screen.queryByTestId(TESTID.mapa)).toBeNull();
    } finally {
      jest.replaceProperty(Platform, 'OS', original);
    }
  });
});
