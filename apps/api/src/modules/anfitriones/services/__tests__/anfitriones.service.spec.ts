import { EstadoSuscripcion, PlanSuscripcion } from '@trekko/contracts';
import type { NegocioRepository } from '../../repositories/negocio.repository';
import type {
  FilaSuscripcion,
  SuscripcionRepository,
} from '../../repositories/suscripcion.repository';
import { AnfitrionesService } from '../anfitriones.service';

function filaActiva(vigenciaFin: string): FilaSuscripcion {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    negocio_id: '22222222-2222-4222-8222-222222222222',
    plan: PlanSuscripcion.Premium,
    estado: EstadoSuscripcion.Activa,
    vigencia_inicio: '2026-11-01',
    vigencia_fin: vigenciaFin,
    monto_mxn: '200',
    enlace_pago: null,
    referencia_pasarela: null,
    created_at: new Date('2026-11-01T12:00:00Z'),
  };
}

describe('AnfitrionesService', () => {
  const negocios = {
    esPropietario: jest.fn(),
  } as unknown as NegocioRepository;
  const suscripciones = {
    buscarActiva: jest.fn(),
  } as unknown as SuscripcionRepository;
  const servicio = new AnfitrionesService(negocios, suscripciones);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('esPropietario devuelve false con ids que no son UUID', async () => {
    expect(await servicio.esPropietario('no-uuid', 'otro')).toBe(false);
  });

  it('esPropietario delega en el repositorio con UUID válidos', async () => {
    (negocios.esPropietario as jest.Mock).mockResolvedValue(true);

    await expect(
      servicio.esPropietario(
        '22222222-2222-4222-8222-222222222222',
        '33333333-3333-4333-8333-333333333333',
      ),
    ).resolves.toBe(true);
  });

  it('obtenerPlan devuelve premium con una suscripción vigente', async () => {
    (suscripciones.buscarActiva as jest.Mock).mockResolvedValue(
      filaActiva('2999-01-01'),
    );

    await expect(
      servicio.obtenerPlan('22222222-2222-4222-8222-222222222222'),
    ).resolves.toMatchObject({
      plan: PlanSuscripcion.Premium,
      estado: 'activa',
      vigenciaFin: '2999-01-01',
    });
  });

  it('obtenerPlan reporta gratuito si la vigencia ya pasó', async () => {
    (suscripciones.buscarActiva as jest.Mock).mockResolvedValue(
      filaActiva('2000-01-01'),
    );

    await expect(
      servicio.obtenerPlan('22222222-2222-4222-8222-222222222222'),
    ).resolves.toEqual({
      plan: PlanSuscripcion.Gratuito,
      estado: null,
      vigenciaFin: null,
    });
  });

  it('obtenerPlan reporta gratuito sin suscripción activa', async () => {
    (suscripciones.buscarActiva as jest.Mock).mockResolvedValue(null);

    await expect(
      servicio.obtenerPlan('22222222-2222-4222-8222-222222222222'),
    ).resolves.toEqual({
      plan: PlanSuscripcion.Gratuito,
      estado: null,
      vigenciaFin: null,
    });
  });
});
