import { EnlacesContactoService } from '../enlaces-contacto.service';

describe('EnlacesContactoService', () => {
  const servicio = new EnlacesContactoService();

  it('construye wa.me y tel a partir de E.164, sin confiar en URLs', () => {
    const enlaces = servicio.construir({
      whatsapp: '+52 000 000 0000',
      telefono: '+52 (000) 000-0000',
    });

    expect(enlaces).toEqual({
      whatsapp: 'https://wa.me/520000000000',
      llamada: 'tel:+520000000000',
    });
  });

  it('no genera enlaces con teléfonos demasiado cortos o basura', () => {
    expect(servicio.construir({ whatsapp: '123', telefono: 'no-telefono' })).toEqual(
      {},
    );
    expect(servicio.construir({})).toEqual({});
    expect(servicio.construir(null)).toEqual({});
  });

  it('sanea el contacto público y descarta URLs no http(s)', () => {
    expect(
      servicio.sanear({
        telefono: '+52 000 000 0000',
        whatsapp: '+520000000000',
        sitioWeb: 'https://ejemplo.mx/visita',
      }),
    ).toEqual({
      telefono: '+520000000000',
      whatsapp: '+520000000000',
      sitioWeb: 'https://ejemplo.mx/visita',
    });

    expect(
      servicio.sanear({
        telefono: '123',
        whatsapp: '+520000000000',
        sitioWeb: 'javascript:alert(1)',
      }),
    ).toEqual({ whatsapp: '+520000000000' });
  });
});
