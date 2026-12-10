import fixtureJson from '../__fixtures__/itinerario-servidor.json';
import {
  generarItinerario,
  type ConfigItinerario,
  type PoiCandidato,
  type PreferenciasItinerario,
} from '../src';

interface Fixture {
  prefs: PreferenciasItinerario;
  config: ConfigItinerario;
  candidatos: PoiCandidato[];
  respuesta: Record<string, unknown> & { origen: string };
}

const fixture = fixtureJson as unknown as Fixture;

/**
 * Paridad servidor/cliente (FRONT-06 §5). El fixture se regeneró en OLA-3-B3:
 * ahora usa `factorSinuosidad = 1.35`, la holgura `factorDuracionRuteo = 1.15`
 * y `bufferParadaMin = 10` tal como los entrega `config_generador`. La decisión
 * OLA3B3-02 documenta el cambio frente a las cifras de BACK-04 (factor 1.3).
 */
describe('itinerario-core — paridad con el fixture del servidor', () => {
  it('reproduce exactamente la respuesta registrada (sin `origen`)', () => {
    const salida = generarItinerario({
      prefs: fixture.prefs,
      candidatos: fixture.candidatos,
      config: fixture.config,
    });

    const { origen: _origen, ...esperada } = fixture.respuesta;
    expect(salida).toEqual(esperada);
  });
});
