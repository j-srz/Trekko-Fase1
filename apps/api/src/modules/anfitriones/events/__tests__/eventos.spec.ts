import {
  EVENTO_SUSCRIPCION_ACTIVADA as ACTIVADA_CATALOGO,
  EVENTO_SUSCRIPCION_VENCIDA as VENCIDA_CATALOGO,
} from '../../../catalogo';
import { EVENTO_SUSCRIPCION_ACTIVADA } from '../suscripcion-activada.event';
import { EVENTO_SUSCRIPCION_VENCIDA } from '../suscripcion-vencida.event';

describe('eventos de suscripción', () => {
  it('usan los mismos nombres que escucha catalogo (B0103-04)', () => {
    expect(EVENTO_SUSCRIPCION_ACTIVADA).toBe(ACTIVADA_CATALOGO);
    expect(EVENTO_SUSCRIPCION_VENCIDA).toBe(VENCIDA_CATALOGO);
  });
});
