import type {
  Actividad,
  DuracionObservada,
  FichaDetalle,
  PrestadorDetalle,
  ResenaFicha,
  RutaDerivada,
  Servicio,
  Tarifa,
} from '@trekko/contracts';

import { ErrorApi } from '@/core/api';

import {
  FichasService,
  RUTAS_API_FICHAS,
  aFichaVista,
  type PuertoClienteFichas,
} from '../fichas.service';

const FICHA_ID = '11111111-1111-4111-8111-111111111111';
const PRESTADOR_ID = '22222222-2222-4222-8222-222222222222';

const SERVICIO: Servicio = {
  id: FICHA_ID,
  prestadorId: PRESTADOR_ID,
  lugarId: null,
  nombre: 'Tour del centro',
  clase: 'tour',
  modalidad: 'punto_encuentro',
  precio: 250,
  unidadPrecio: 'persona',
  duracionMin: 90,
  estado: 'publicado',
  esEjemplo: false,
  descripcion: 'Recorrido guiado por el centro histórico.',
  categoriaId: 1,
  destinoId: 1,
  puntoEncuentro: { lat: 21.88, lng: -102.29 },
  areaCobertura: null,
  duracionMax: 120,
  capacidad: 12,
  idiomas: ['español', 'inglés'],
  incluye: ['guía', 'agua'],
  requiereReserva: true,
  horario: null,
  temporada: 'todo el año',
  telefono: null,
  whatsapp: '+524491234567',
  sitioWeb: null,
  instagram: null,
  creadoEn: '2026-12-01T10:00:00.000Z',
  actualizadoEn: '2026-12-01T10:00:00.000Z',
  contacto: { whatsapp: '+524491234567' },
  contactoOrigen: 'prestador',
};

const FICHA: FichaDetalle = {
  id: FICHA_ID,
  tipo: 'servicio',
  nombre: 'Tour del centro',
  estado: 'publicado',
  esEjemplo: false,
  contacto: { whatsapp: '+524491234567' },
  contactoOrigen: 'prestador',
  media: [
    {
      id: 'media-1',
      fichaId: FICHA_ID,
      poiId: null,
      url: 'https://cdn.trekko.mx/tour.jpg',
      miniaturaUrl: null,
      alt: 'Tour',
      credito: null,
      orden: 0,
      esPortada: true,
      creadoEn: '2026-12-01T10:00:00.000Z',
    },
  ],
  servicio: SERVICIO,
};

const TARIFA: Tarifa = {
  id: '33333333-3333-4333-8333-333333333333',
  fichaId: FICHA_ID,
  nombre: 'Adulto',
  tipoPersona: 'adulto',
  precio: 250,
  moneda: 'MXN',
  unidad: 'persona',
  condiciones: null,
  vigenciaInicio: null,
  vigenciaFin: null,
  esBase: true,
};

const DURACION: DuracionObservada = {
  fichaId: FICHA_ID,
  declaracion: { duracionMin: 90, duracionMax: 120 },
  fuentes: [
    {
      fuente: 'check_in',
      p50Min: 95,
      p90Min: 110,
      n: 4,
      actualizadoEn: '2026-12-01T10:00:00.000Z',
    },
  ],
};

const RESENAS: ResenaFicha[] = [
  {
    id: '44444444-4444-4444-8444-444444444444',
    calificacion: 4,
    texto: 'Muy buen recorrido.',
    origen: 'semilla',
    creadoEn: '2026-12-01T10:00:00.000Z',
    autor: { nombre: 'Equipo Trekko' },
  },
];

const PRESTADOR: PrestadorDetalle = {
  id: PRESTADOR_ID,
  tipo: 'persona',
  nombre: 'Guía local',
  descripcion: null,
  telefono: null,
  whatsapp: '+524491234567',
  correoContacto: null,
  sitioWeb: null,
  instagram: null,
  idiomas: ['español'],
  verificado: true,
  estado: 'activo',
  creadoEn: '2026-12-01T10:00:00.000Z',
  actualizadoEn: '2026-12-01T10:00:00.000Z',
  servicios: [],
};

const ACTIVIDAD: Actividad = {
  id: '55555555-5555-4555-8555-555555555555',
  lugarId: '66666666-6666-4666-8666-666666666666',
  servicioId: null,
  nombre: 'Caminata al cerro',
  modo: 'autoguiada',
  sendero: null,
  dificultad: 'media',
  descripcion: null,
  categoriaId: null,
  destinoId: null,
  duracionMin: 120,
  duracionMax: 150,
  temporada: null,
  requiereEquipo: true,
  edadMin: 12,
  costo: 0,
  esRecomendacion: false,
  estado: 'publicado',
  esEjemplo: false,
  creadoEn: '2026-12-01T10:00:00.000Z',
  actualizadoEn: '2026-12-01T10:00:00.000Z',
  contacto: {},
  contactoOrigen: null,
};

function clienteFalso(sobre: Partial<PuertoClienteFichas> = {}): PuertoClienteFichas {
  return {
    get: jest.fn(),
    post: jest.fn(),
    ...sobre,
  };
}

describe('FichasService', () => {
  it('aplana el servicio y conserva el contacto heredado del prestador', () => {
    const vista = aFichaVista(FICHA);

    expect(vista.contactoOrigen).toBe('prestador');
    expect(vista.descripcion).toBe('Recorrido guiado por el centro histórico.');
    expect(vista.media).toEqual(['https://cdn.trekko.mx/tour.jpg']);
    expect(vista.prestadorId).toBe(PRESTADOR_ID);
    expect(vista.puntoEncuentro).toEqual({ lat: 21.88, lng: -102.29 });
    expect(vista.duracionMin).toBe(90);
    expect(vista.duracionMax).toBe(120);
  });

  it('obtiene la ficha y devuelve null en 404', async () => {
    const get = jest.fn().mockResolvedValueOnce(FICHA);
    const servicio = new FichasService({ cliente: clienteFalso({ get }) });

    await expect(servicio.obtener(FICHA_ID)).resolves.toMatchObject({
      id: FICHA_ID,
      nombre: 'Tour del centro',
    });
    expect(get).toHaveBeenCalledWith(`/fichas/${FICHA_ID}`);

    get.mockRejectedValueOnce(new ErrorApi(404, 'NO_ENCONTRADO', 'x', null));
    await expect(servicio.obtener('otra')).resolves.toBeNull();
  });

  it('lista tarifas, duración y reseñas con las rutas del contrato', async () => {
    const get = jest
      .fn()
      .mockResolvedValueOnce([TARIFA])
      .mockResolvedValueOnce(DURACION)
      .mockResolvedValueOnce({ data: RESENAS, meta: { page: 1, limit: 50, total: 1 } });
    const servicio = new FichasService({ cliente: clienteFalso({ get }) });

    await expect(servicio.listarTarifas(FICHA_ID)).resolves.toEqual([TARIFA]);
    await expect(servicio.obtenerDuracion(FICHA_ID)).resolves.toEqual(DURACION);
    await expect(servicio.listarResenas(FICHA_ID)).resolves.toEqual(RESENAS);

    expect(get).toHaveBeenNthCalledWith(1, RUTAS_API_FICHAS.tarifas(FICHA_ID));
    expect(get).toHaveBeenNthCalledWith(2, RUTAS_API_FICHAS.duracion(FICHA_ID));
    expect(get).toHaveBeenNthCalledWith(3, RUTAS_API_FICHAS.resenas(FICHA_ID));
  });

  it('lista servicios y actividades de un lugar en una sola llamada al hook', async () => {
    const get = jest
      .fn()
      .mockResolvedValueOnce({
        data: [SERVICIO],
        meta: { page: 1, limit: 50, total: 1 },
      })
      .mockResolvedValueOnce({
        data: [ACTIVIDAD],
        meta: { page: 1, limit: 50, total: 1 },
      });
    const servicio = new FichasService({ cliente: clienteFalso({ get }) });

    const ofertas = await servicio.listarOfertasLugar(ACTIVIDAD.lugarId ?? '');

    expect(ofertas).toEqual([
      expect.objectContaining({ id: SERVICIO.id, tipo: 'servicio', clase: 'tour' }),
      expect.objectContaining({
        id: ACTIVIDAD.id,
        tipo: 'actividad',
        modo: 'autoguiada',
        precio: 0,
      }),
    ]);
    expect(get).toHaveBeenCalledWith(
      RUTAS_API_FICHAS.serviciosDeLugar(ACTIVIDAD.lugarId ?? ''),
    );
    expect(get).toHaveBeenCalledWith(
      RUTAS_API_FICHAS.actividadesDeLugar(ACTIVIDAD.lugarId ?? ''),
    );
  });

  it('obtiene el perfil público y devuelve null si no existe', async () => {
    const get = jest.fn().mockResolvedValueOnce(PRESTADOR);
    const servicio = new FichasService({ cliente: clienteFalso({ get }) });

    await expect(servicio.obtenerPrestador(PRESTADOR_ID)).resolves.toEqual(PRESTADOR);
    expect(get).toHaveBeenCalledWith(`/prestadores/${PRESTADOR_ID}`);

    get.mockRejectedValueOnce(new ErrorApi(404, 'NO_ENCONTRADO', 'x', null));
    await expect(servicio.obtenerPrestador('otro')).resolves.toBeNull();
  });

  it('deriva una ruta con atribución sin tocar la original', async () => {
    const derivada: RutaDerivada = {
      id: '77777777-7777-4777-8777-777777777777',
      rutaOrigenId: '88888888-8888-4888-8888-888888888888',
      version: 2,
      esDerivada: true,
      atribucion: 'Basada en la ruta "Original" de Trekko',
      titulo: 'Mi copia',
      paradas: [{ poiId: 'poi-1', orden: 1, duracionVisitaMin: 60 }],
    };
    const post = jest.fn().mockResolvedValue(derivada);
    const servicio = new FichasService({ cliente: clienteFalso({ post }) });

    await expect(servicio.derivarRuta(derivada.rutaOrigenId, 'Mi copia')).resolves.toEqual(
      derivada,
    );
    expect(post).toHaveBeenCalledWith(`/rutas/${derivada.rutaOrigenId}/derivar`, {
      titulo: 'Mi copia',
    });
  });
});
