import type { ItinerarioPropuesta } from '@trekko/contracts';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import {
  crearCategoria,
  crearMunicipio,
} from '../../../../../test/helpers/fakes-catalogo';
import type { ServicioItinerarios } from '../../services/itinerarios.service';
import type { ServicioRutas } from '../../services/rutas.service';
import type { ItinerarioVista, ResultadoGeneracion } from '../../types';
import { useGenerarItinerario } from '../useGenerarItinerario';
import { useGuardarItinerario } from '../useGuardarItinerario';
import { useItinerarioDetalle, useItinerarios } from '../useItinerarios';
import { useRuta } from '../useRutas';

const PROPUESTA: ItinerarioPropuesta = {
  parametros: {
    municipioId: 1,
    fecha: '2026-12-01',
    duracionHoras: 4,
    presupuestoMxn: 1000,
    intereses: [],
    incluirHospedaje: false,
    permitirDividirDias: false,
    horaInicio: '09:00',
  },
  dias: [],
  costoTotalMxn: 100,
  duracionTotalMin: 60,
  desglose: {
    accesos: 100,
    comida: 0,
    compras: 0,
    hospedaje: 0,
    traslados: 0,
  },
  dentroDePresupuesto: true,
  advertencias: [],
  sugerencias: [],
  origen: 'local',
};

const VISTA: ItinerarioVista = {
  id: 'it-1',
  opId: 'it-1',
  servidorId: null,
  titulo: 'Viaje',
  propuesta: PROPUESTA,
  creadoEn: Date.now(),
  estadoSync: 'pendiente',
  motivoRechazo: null,
};

function diferido<T>() {
  let resolver!: (valor: T) => void;
  const promesa = new Promise<T>((resolverPromesa) => {
    resolver = resolverPromesa;
  });
  return { promesa, resolver };
}

describe('guardas de doble envío (FRONT-07)', () => {
  it('generar dos veces seguidas solo lanza una petición', async () => {
    const pendiente = diferido<ResultadoGeneracion>();
    const servicio = {
      obtenerMunicipios: jest.fn(async () => [crearMunicipio()]),
      obtenerCategorias: jest.fn(async () => [crearCategoria()]),
      generar: jest.fn(() => pendiente.promesa),
    } as unknown as ServicioItinerarios;

    const { result } = await renderHook(() =>
      useGenerarItinerario({
        servicio,
        conectado: true,
        hoy: '2026-11-25',
      }),
    );

    await waitFor(() => expect(result.current.cargandoCatalogos).toBe(false));

    await act(async () => {
      const primera = result.current.generar();
      const segunda = result.current.generar();
      expect(servicio.generar).toHaveBeenCalledTimes(1);
      pendiente.resolver({ propuesta: PROPUESTA, candidatos: 0, omitidos: 0 });
      await Promise.all([primera, segunda]);
    });
  });

  it('guardar dos veces seguidas solo crea un itinerario', async () => {
    const pendiente = diferido<ItinerarioVista>();
    const servicio = {
      guardar: jest.fn(() => pendiente.promesa),
    } as unknown as ServicioItinerarios;

    const { result } = await renderHook(() =>
      useGuardarItinerario({ servicio, conectado: false }),
    );

    await act(async () => {
      const primera = result.current.guardar(PROPUESTA, 'Viaje');
      const segunda = result.current.guardar(PROPUESTA, 'Viaje');
      expect(servicio.guardar).toHaveBeenCalledTimes(1);
      pendiente.resolver(VISTA);
      await Promise.all([primera, segunda]);
    });
  });

  it('usar una ruta dos veces seguidas solo crea un itinerario', async () => {
    const pendiente = diferido<ItinerarioVista>();
    const servicio = {
      obtenerRuta: jest.fn(async () => null),
      sincronizar: jest.fn(async () => undefined),
      usarRuta: jest.fn(() => pendiente.promesa),
    } as unknown as ServicioRutas;

    const { result } = await renderHook(() =>
      useRuta('ruta-1', { servicio, conectado: false }),
    );

    await act(async () => {
      const primera = result.current.usar('2026-12-01');
      const segunda = result.current.usar('2026-12-01');
      expect(servicio.usarRuta).toHaveBeenCalledTimes(1);
      pendiente.resolver(VISTA);
      await Promise.all([primera, segunda]);
    });
  });

  it('eliminar dos veces seguidas solo borra una vez', async () => {
    const pendiente = diferido<void>();
    const servicio = {
      observarItinerarios: (oyente: (lista: ItinerarioVista[]) => void) => {
        oyente([VISTA]);
        return () => undefined;
      },
      eliminarItinerario: jest.fn(() => pendiente.promesa),
    } as unknown as ServicioItinerarios;

    const { result } = await renderHook(() =>
      useItinerarios({ servicio, conectado: false }),
    );
    await waitFor(() => expect(result.current.cargando).toBe(false));

    await act(async () => {
      const primera = result.current.eliminar('it-1');
      const segunda = result.current.eliminar('it-1');
      expect(servicio.eliminarItinerario).toHaveBeenCalledTimes(1);
      pendiente.resolver();
      await Promise.all([primera, segunda]);
    });
  });

  it('el detalle también protege el borrado y expone recargar', async () => {
    const pendiente = diferido<void>();
    const servicio = {
      observarItinerarios: (oyente: (lista: ItinerarioVista[]) => void) => {
        oyente([VISTA]);
        return () => undefined;
      },
      eliminarItinerario: jest.fn(() => pendiente.promesa),
    } as unknown as ServicioItinerarios;

    const { result } = await renderHook(() =>
      useItinerarioDetalle({ id: 'it-1', servicio, conectado: false }),
    );
    await waitFor(() => expect(result.current.itinerario).not.toBeNull());

    await act(async () => {
      const primera = result.current.eliminar();
      const segunda = result.current.eliminar();
      expect(servicio.eliminarItinerario).toHaveBeenCalledTimes(1);
      pendiente.resolver();
      await Promise.all([primera, segunda]);
    });

    expect(typeof result.current.recargar).toBe('function');
  });
});
