import { fireEvent, render, screen } from '@testing-library/react-native';

import type { ItinerarioPropuesta } from '@trekko/contracts';

import { cadenas } from '@/core/i18n/es';

import { ResultadoItinerario } from '../ResultadoItinerario';
import { TESTID, testIdEstimado } from '../../types';

function propuesta(parcial: Partial<ItinerarioPropuesta> = {}): ItinerarioPropuesta {
  return {
    parametros: {
      municipioId: 1,
      fecha: '2026-11-29',
      duracionHoras: 5.5,
      presupuestoMxn: 1000,
      intereses: [],
      incluirHospedaje: false,
      permitirDividirDias: false,
      horaInicio: '09:00',
      modoTransporte: 'auto',
    },
    dias: [
      {
        dia: 1,
        fecha: '2026-11-29',
        paradas: [
          {
            orden: 1,
            poiId: 'poi-1',
            nombre: 'Plaza',
            categoriaSlug: 'atractivo',
            horaLlegada: '09:00',
            duracionVisitaMin: 60,
            costoMxn: 0,
            traslado: null,
          },
          {
            orden: 2,
            poiId: 'poi-2',
            nombre: 'Mirador',
            categoriaSlug: 'atractivo',
            horaLlegada: '10:20',
            duracionVisitaMin: 90,
            costoMxn: 50,
            traslado: { km: 13.33, min: 20, costoMxn: 66.67, m: 13333, estimado: true },
          },
        ],
      },
    ],
    costoTotalMxn: 650,
    duracionTotalMin: 330,
    distanciaTotalM: 13333,
    desglose: {
      accesos: 50,
      comida: 250,
      compras: 150,
      hospedaje: 0,
      traslados: 200,
    },
    dentroDePresupuesto: true,
    advertencias: [],
    sugerencias: [],
    origen: 'servidor',
    ...parcial,
  };
}

describe('ResultadoItinerario (FRONT-06)', () => {
  it('siempre muestra costo total y duración y los anuncia', async () => {
    await render(<ResultadoItinerario propuesta={propuesta()} />);

    expect(
      screen.getByRole('header', { name: cadenas.itinerarios.resultado.titulo }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.resultadoTotal)).toHaveTextContent('$650');
    expect(screen.getByTestId(TESTID.resultadoDuracion)).toHaveTextContent(
      '5 h 30 min',
    );
    expect(screen.getByTestId(TESTID.resultadoModo)).toHaveTextContent('Auto');
    expect(screen.getByTestId(TESTID.resultadoDistancia)).toHaveTextContent(
      '13.3 km',
    );
    expect(
      screen.getByTestId(testIdEstimado(1, 'poi-2')),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(`${cadenas.itinerarios.resultado.total}: $650`),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(cadenas.itinerarios.resultado.dentroPresupuesto),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(cadenas.itinerarios.resultado.estimacionTraslados),
    ).toBeOnTheScreen();
  });

  it('avisa cuando el itinerario se calculó sin conexión', async () => {
    await render(
      <ResultadoItinerario
        candidatos={12}
        propuesta={propuesta({
          origen: 'local',
          datosActualizadosA: '2026-11-24T10:00:00.000Z',
        })}
      />,
    );

    expect(screen.getByText(cadenas.itinerarios.local.titulo)).toBeOnTheScreen();
    expect(
      screen.getByText(new RegExp(cadenas.itinerarios.local.conFecha)),
    ).toBeOnTheScreen();
    expect(screen.getByText(/12 lugares guardados/)).toBeOnTheScreen();
  });

  it('muestra el presupuesto excedido con icono y texto', async () => {
    await render(
      <ResultadoItinerario
        propuesta={propuesta({ dentroDePresupuesto: false })}
      />,
    );

    expect(
      screen.getByText(cadenas.itinerarios.resultado.fueraPresupuesto),
    ).toBeOnTheScreen();
  });

  it('aplica la sugerencia de dividir en dos días', async () => {
    const dividir = jest.fn();
    await render(
      <ResultadoItinerario
        onDividirDias={dividir}
        propuesta={propuesta({
          sugerencias: [
            {
              tipo: 'DIVIDIR_DOS_DIAS',
              mensaje: 'Se puede dividir',
            },
          ],
        })}
      />,
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: cadenas.itinerarios.alertas.dividirDias,
      }),
    );
    expect(dividir).toHaveBeenCalledTimes(1);
  });

  it('abre la ficha de la alternativa económica sugerida', async () => {
    const ver = jest.fn();
    await render(
      <ResultadoItinerario
        onVerAlternativa={ver}
        propuesta={propuesta({
          sugerencias: [
            {
              tipo: 'ALTERNATIVA_ECONOMICA',
              mensaje: 'Prueba otra opción',
              poiId: 'poi-9',
            },
          ],
        })}
      />,
    );

    await fireEvent.press(
      screen.getByRole('button', {
        name: cadenas.itinerarios.alertas.verAlternativa,
      }),
    );
    expect(ver).toHaveBeenCalledWith('poi-9');
  });

  it('permite guardar y anuncia el estado del botón', async () => {
    const guardar = jest.fn();
    await render(
      <ResultadoItinerario onGuardar={guardar} propuesta={propuesta()} />,
    );

    const boton = screen.getByTestId(TESTID.guardar);
    expect(boton.props.accessibilityState).toEqual({
      disabled: false,
      busy: false,
    });
    await fireEvent.press(boton);
    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it('en modo lectura no ofrece guardar ni editar', async () => {
    await render(
      <ResultadoItinerario onGuardar={jest.fn()} propuesta={propuesta()} soloLectura />,
    );

    expect(screen.queryByTestId(TESTID.guardar)).toBeNull();
  });

  it('lee el modo legacy `a_pie` como caminando', async () => {
    const base = propuesta();
    await render(
      <ResultadoItinerario
        propuesta={{
          ...base,
          parametros: {
            ...base.parametros,
            modoTransporte: undefined,
            medioTransporte: 'a_pie',
          },
        }}
      />,
    );

    expect(screen.getByTestId(TESTID.resultadoModo)).toHaveTextContent(
      'Caminando',
    );
  });

  it('dibuja la polyline real del traslado cuando existe', async () => {
    const base = propuesta();
    const dia = base.dias[0];
    const parada = dia?.paradas[1];
    expect(dia).toBeDefined();
    expect(parada).toBeDefined();

    await render(
      <ResultadoItinerario
        coordenadas={{
          'poi-1': { lat: 21.88, lng: -102.3 },
          'poi-2': { lat: 21.9, lng: -102.3 },
        }}
        propuesta={{
          ...base,
          dias: [
            {
              ...dia!,
              paradas: [
                dia!.paradas[0]!,
                {
                  ...parada!,
                  traslado: {
                    ...parada!.traslado!,
                    polyline: '??AC@B',
                  },
                },
              ],
            },
          ],
        }}
      />,
    );

    expect(screen.getByTestId(TESTID.resultadoMapa)).toBeOnTheScreen();
    // Vector manual: (0,0) → (1e-6,2e-6) → (0,0).
    expect(
      screen.getByTestId(`${TESTID.resultadoMapa}-segmento-0`).props
        .accessibilityLabel,
    ).toContain('"latitude":0.000001');
  });

  it('sin polyline dibuja la línea recta entre paradas con coordenadas locales', async () => {
    await render(
      <ResultadoItinerario
        coordenadas={{
          'poi-1': { lat: 21.88, lng: -102.3 },
          'poi-2': { lat: 21.9, lng: -102.3 },
        }}
        propuesta={propuesta({
          dias: [
            {
              dia: 1,
              fecha: '2026-11-29',
              paradas: [
                {
                  orden: 1,
                  poiId: 'poi-1',
                  nombre: 'Plaza',
                  categoriaSlug: 'atractivo',
                  horaLlegada: '09:00',
                  duracionVisitaMin: 60,
                  costoMxn: 0,
                  traslado: null,
                },
                {
                  orden: 2,
                  poiId: 'poi-2',
                  nombre: 'Mirador',
                  categoriaSlug: 'atractivo',
                  horaLlegada: '10:00',
                  duracionVisitaMin: 60,
                  costoMxn: 0,
                  traslado: { km: 2.2, min: 5, costoMxn: 11 },
                },
              ],
            },
          ],
        })}
      />,
    );

    expect(
      screen.getByTestId(`${TESTID.resultadoMapa}-segmento-0`).props
        .accessibilityLabel,
    ).toContain('"latitude":21.9');
  });
});
