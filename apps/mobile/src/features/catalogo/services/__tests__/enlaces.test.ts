import { Linking } from 'react-native';

import {
  abrirEnlace,
  aE164,
  enlaceLlamada,
  enlaceMapa,
  enlaceWhatsApp,
  enlacesDeContacto,
} from '../enlaces';

describe('enlaces de contacto y mapas (FRONT-04 tarea 5)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('valida E.164 con 8–15 dígitos', () => {
    expect(aE164('+52 (33) 1234 5678')).toBe('+523312345678');
    expect(aE164('3312345678')).toBe('+3312345678');
    expect(aE164('123')).toBeNull();
    expect(aE164('+1234567890123456')).toBeNull();
    expect(aE164(undefined)).toBeNull();
  });

  it('construye los enlaces de WhatsApp y llamada', () => {
    expect(enlaceWhatsApp('+52 33 1234 5678')).toBe('https://wa.me/523312345678');
    expect(enlaceLlamada('+52 33 1234 5678')).toBe('tel:+523312345678');
    expect(enlaceWhatsApp('abc')).toBeNull();
  });

  it('prefiere los enlaces válidos del API', () => {
    expect(
      enlacesDeContacto(
        { whatsapp: 'https://wa.me/523300000000', llamada: 'tel:+523311111111' },
        { whatsapp: '+523399999999', telefono: '+523388888888' },
      ),
    ).toEqual({
      whatsapp: 'https://wa.me/523300000000',
      llamada: 'tel:+523311111111',
    });
  });

  it('construye enlaces desde el contacto si faltan en el API', () => {
    expect(
      enlacesDeContacto({}, { whatsapp: '+523399999999', telefono: '+523388888888' }),
    ).toEqual({
      whatsapp: 'https://wa.me/523399999999',
      llamada: 'tel:+523388888888',
    });
  });

  it('descarta enlaces con esquema o formato no permitido', () => {
    expect(
      enlacesDeContacto(
        { whatsapp: 'javascript:alert(1)', llamada: 'tel:abc' },
        { whatsapp: 'no-es-telefono' },
      ),
    ).toEqual({});
  });

  it('genera la URL universal de Google Maps con las coordenadas', () => {
    expect(enlaceMapa({ lat: 21.8798228, lng: -102.2960467 })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=21.879823,-102.296047',
    );
  });

  it('abre el enlace y reporta cuando el dispositivo no puede', async () => {
    const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    await expect(abrirEnlace('https://wa.me/523300000000')).resolves.toBe(true);
    expect(abrir).toHaveBeenCalledWith('https://wa.me/523300000000');

    abrir.mockRejectedValueOnce(new Error('sin app'));
    await expect(abrirEnlace('tel:+523300000000')).resolves.toBe(false);
  });
});
