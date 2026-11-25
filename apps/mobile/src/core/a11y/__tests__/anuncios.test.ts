import { AccessibilityInfo } from 'react-native';

import { anunciarMensaje } from '../anuncios';

describe('anuncios de accesibilidad (FRONT-07)', () => {
  let anuncio: jest.SpyInstance;

  beforeEach(() => {
    anuncio = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    anuncio.mockRestore();
  });

  it('anuncia en iOS (VoiceOver no entiende accessibilityLiveRegion)', () => {
    anunciarMensaje('No pudimos guardar el itinerario.', 'ios');
    expect(anuncio).toHaveBeenCalledWith('No pudimos guardar el itinerario.');
  });

  it('no duplica la locución en Android, que ya usa accessibilityLiveRegion', () => {
    anunciarMensaje('No pudimos guardar el itinerario.', 'android');
    expect(anuncio).not.toHaveBeenCalled();
  });

  it('ignora mensajes vacíos', () => {
    anunciarMensaje('   ', 'ios');
    expect(anuncio).not.toHaveBeenCalled();
  });
});
