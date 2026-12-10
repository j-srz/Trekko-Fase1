import { render, screen } from '@testing-library/react-native';

import type { ItinerarioPropuesta } from '@trekko/contracts';

const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'it-1' }),
  useRouter: () => ({ back: mockBack }),
}));

jest.mock('@/core/conectividad/use-conectividad', () => ({
  useConectividad: () => ({ conectado: false }),
}));

/** La red está caída: el detalle no debe depender de ella. */
jest.mock('@/core/api', () => ({
  clienteApi: {
    get: jest.fn(async () => {
      throw new Error('sin red');
    }),
    post: jest.fn(async () => {
      throw new Error('sin red');
    }),
  },
}));

/** El mapa nativo no se monta en Jest; solo se necesita su disponibilidad. */
jest.mock('@/features/mapa/components/MapaPois', () => ({
  mapaNativoDisponible: () => true,
}));

function mockCrearPropuesta(): ItinerarioPropuesta {
  return {
  parametros: {
    municipioId: 1,
    fecha: '2026-12-01',
    duracionHoras: 4,
    presupuestoMxn: 1000,
    intereses: [],
    incluirHospedaje: false,
    permitirDividirDias: false,
    horaInicio: '09:00',
    modoTransporte: 'caminando',
  },
  dias: [
    {
      dia: 1,
      fecha: '2026-12-01',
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
          horaLlegada: '10:15',
          duracionVisitaMin: 60,
          costoMxn: 50,
          traslado: {
            km: 1.2,
            min: 15,
            costoMxn: 0,
            m: 1200,
            estimado: true,
          },
        },
      ],
    },
  ],
  costoTotalMxn: 50,
  duracionTotalMin: 135,
  distanciaTotalM: 1200,
  desglose: {
    accesos: 50,
    comida: 0,
    compras: 0,
    hospedaje: 0,
    traslados: 0,
  },
  dentroDePresupuesto: true,
  advertencias: [],
  sugerencias: [],
  origen: 'local',
  datosActualizadosA: '2026-11-30T10:00:00.000Z',
  };
}

jest.mock('@/features/itinerarios/hooks/useItinerarios', () => ({
  useItinerarioDetalle: () => ({
    itinerario: {
      id: 'it-1',
      opId: 'it-1',
      servidorId: null,
      titulo: 'Caminata',
      propuesta: mockCrearPropuesta(),
      creadoEn: 1,
      estadoSync: 'pendiente',
      motivoRechazo: null,
    },
    cargando: false,
    error: null,
    eliminando: false,
    eliminar: jest.fn(async () => true),
    recargar: jest.fn(),
  }),
}));

jest.mock('@/features/itinerarios/hooks/useTrazadoItinerario', () => ({
  useTrazadoItinerario: () => ({
    'poi-1': { lat: 21.88, lng: -102.3 },
    'poi-2': { lat: 21.9, lng: -102.3 },
  }),
}));

import { clienteApi } from '@/core/api';

import { TESTID, testIdEstimado } from '../types';
import PantallaItinerarioDetalle from '../../../../app/itinerario/[id]';

describe('detalle de itinerario guardado (OLA-3-B3)', () => {
  it('muestra modo, distancia, m, estimado y trazo sin usar la red', async () => {
    await render(<PantallaItinerarioDetalle />);

    expect(screen.getByTestId(TESTID.resultadoModo)).toHaveTextContent(
      'Caminando',
    );
    expect(screen.getByTestId(TESTID.resultadoDistancia)).toHaveTextContent(
      '1.2 km',
    );
    expect(screen.getByText(/1.2 km · 15 min/)).toBeOnTheScreen();
    expect(
      screen.getByTestId(testIdEstimado(1, 'poi-2')),
    ).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.resultadoMapa)).toBeOnTheScreen();
    expect(
      screen.getByTestId(`${TESTID.resultadoMapa}-segmento-0`).props
        .accessibilityLabel,
    ).toContain('"latitude":21.9');
    expect(clienteApi.get).not.toHaveBeenCalled();
    expect(clienteApi.post).not.toHaveBeenCalled();
  });
});
