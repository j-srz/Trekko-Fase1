import {
  firmarCuerpo,
  leerEventoPago,
  procesarWebhook,
  verificarFirmaHmac,
} from '../firma-webhook';

const SECRETO = 'secreto-webhook-de-prueba';
const CUERPO = Buffer.from(
  JSON.stringify({ referenciaPasarela: 'ref-1', estadoPago: 'aprobado' }),
);

describe('firma-webhook', () => {
  it('acepta un HMAC sha256 correcto y lee el evento', () => {
    const firma = firmarCuerpo(CUERPO, SECRETO);

    expect(
      verificarFirmaHmac({ 'x-pasarela-firma': firma }, CUERPO, SECRETO),
    ).toBe(true);
    expect(
      procesarWebhook({ 'x-pasarela-firma': firma }, CUERPO, SECRETO),
    ).toEqual({ valido: true, referencia: 'ref-1', estadoPago: 'aprobado' });
  });

  it('rechaza una firma alterada o con otro secreto', () => {
    const firma = firmarCuerpo(CUERPO, SECRETO);
    const hex = firma.slice(7);
    const alterada = `sha256=${hex[0] === '0' ? '1' : '0'}${hex.slice(1)}`;

    expect(
      verificarFirmaHmac({ 'x-pasarela-firma': alterada }, CUERPO, SECRETO),
    ).toBe(false);
    expect(
      verificarFirmaHmac(
        { 'x-pasarela-firma': firma },
        CUERPO,
        'otro-secreto',
      ),
    ).toBe(false);
  });

  it('rechaza siempre si no hay secreto configurado', () => {
    const firma = firmarCuerpo(CUERPO, SECRETO);

    expect(
      procesarWebhook({ 'x-pasarela-firma': firma }, CUERPO, undefined),
    ).toEqual({ valido: false });
  });

  it('rechaza sin cabecera o con formato inválido', () => {
    expect(verificarFirmaHmac({}, CUERPO, SECRETO)).toBe(false);
    expect(
      verificarFirmaHmac({ 'x-pasarela-firma': 'sha256=xyz' }, CUERPO, SECRETO),
    ).toBe(false);
  });

  it('rechaza un cuerpo malformado incluso con firma válida', () => {
    const cuerpo = Buffer.from('{no es json');
    const firma = firmarCuerpo(cuerpo, SECRETO);

    expect(
      procesarWebhook({ 'x-pasarela-firma': firma }, cuerpo, SECRETO),
    ).toEqual({ valido: false });
    expect(leerEventoPago(cuerpo)).toBeNull();
  });

  it('rechaza un estado de pago desconocido', () => {
    const cuerpo = Buffer.from(
      JSON.stringify({ referenciaPasarela: 'ref-1', estadoPago: 'exitoso' }),
    );
    const firma = firmarCuerpo(cuerpo, SECRETO);

    expect(
      procesarWebhook({ 'x-pasarela-firma': firma }, cuerpo, SECRETO),
    ).toEqual({ valido: false });
  });
});
