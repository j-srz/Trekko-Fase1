import type { CategoriaPublica, MunicipioPublico, PoiDetalle } from '@trekko/contracts';

import type { Poi } from '@/core/db/modelos';

import { CatalogoService, RUTA_POI_DETALLE } from '../catalogo.service';

const CATEGORIA = { id: 1, slug: 'comida', nombre: 'Comida' };

const FILA = {
  id: 'fonda',
  nombre: 'Fonda La Esquina',
  categoriaId: 1,
  categoriaSlug: 'comida',
  categoriaNombre: 'Comida',
  municipioId: 1,
  ubicacionLat: 21.88,
  ubicacionLng: -102.29,
  costoPromedio: 120,
  destacado: false,
  puntuacionVisible: null,
  numResenas: 0,
  enlacesJson: {},
  activo: true,
  actualizadoEn: 1,
  esEjemplo: false,
  destinoId: 9,
  contactoOrigen: null,
  descripcion: null,
  direccion: null,
  horarioJson: null,
  contactoJson: null,
  fotosJson: null,
  duracionVisitaMin: null,
  puntoSeguro: null,
  negocioJson: null,
} as unknown as Poi;

const DETALLE: PoiDetalle = {
  id: 'fonda',
  nombre: 'Fonda La Esquina',
  categoria: CATEGORIA,
  municipioId: 1,
  destinoId: 1,
  esEjemplo: false,
  ubicacion: { lat: 21.88, lng: -102.29 },
  costoPromedio: 120,
  abiertoAhora: true,
  destacado: false,
  puntuacionVisible: null,
  numResenas: 0,
  enlaces: {},
  descripcion: 'Comida casera',
  direccion: 'Calle Colón 123',
  horario: { lun: [['09:00', '18:00']], mar: [], mie: [], jue: [], vie: [], sab: [], dom: [] },
  contacto: {},
  contactoOrigen: null,
  fotos: [],
  duracionVisitaMin: 45,
  puntoSeguro: false,
  negocio: null,
  resenas: { total: 0, items: [] },
};

function crearServicio() {
  const poiRepo = {
    observarPoisActivos: jest.fn((oyente: (pois: Poi[]) => void) => {
      oyente([FILA]);
      return jest.fn();
    }),
    obtenerPoi: jest.fn(async () => FILA),
    guardarDetalle: jest.fn(async () => undefined),
  };
  const catalogoRepo = {
    obtenerCategorias: jest.fn(
      async (): Promise<CategoriaPublica[]> => [
        { id: 1, slug: 'comida', nombre: 'Comida', tipoGasto: 'comida', icono: null },
      ],
    ),
    obtenerMunicipios: jest.fn(
      async (): Promise<MunicipioPublico[]> => [
        {
          id: 1,
          clave: 'aguascalientes',
          nombre: 'Aguascalientes',
          esPuebloMagico: false,
          centroide: { lat: 21.88, lng: -102.29 },
        },
      ],
    ),
  };
  const metaRepo = { obtener: jest.fn(async () => '2026-11-24T19:00:00.000Z') };
  const get = jest.fn(async () => DETALLE);
  const cliente = { get } as unknown as {
    get<T>(ruta: string): Promise<T>;
  };
  const sincronizar = jest.fn(async () => undefined);

  const servicio = new CatalogoService({
    poiRepo,
    catalogoRepo,
    metaRepo,
    cliente,
    sincronizar,
  });

  return { servicio, poiRepo, cliente, sincronizar, metaRepo };
}

describe('CatalogoService (FRONT-04)', () => {
  it('observa la caché y expone un modelo de UI desacoplado de WatermelonDB', () => {
    const { servicio } = crearServicio();
    const oyente = jest.fn();

    servicio.observarPois(oyente);

    expect(oyente).toHaveBeenCalledWith([
      expect.objectContaining({
        id: 'fonda',
        nombre: 'Fonda La Esquina',
        categoria: CATEGORIA,
        costoPromedio: 120,
        horario: null,
        enlaces: {},
        esEjemplo: false,
        destinoId: 9,
        contactoOrigen: null,
      }),
    ]);
  });

  it('refresca E-09, cachea el detalle y devuelve la copia local', async () => {
    const { servicio, poiRepo, cliente } = crearServicio();

    const resultado = await servicio.actualizarPoi('fonda');

    expect(cliente.get).toHaveBeenCalledWith(`${RUTA_POI_DETALLE}/fonda`);
    expect(poiRepo.guardarDetalle).toHaveBeenCalledWith(DETALLE);
    expect(resultado?.id).toBe('fonda');
  });

  it('lee la marca del último sync y delega la sincronización', async () => {
    const { servicio, sincronizar, metaRepo } = crearServicio();

    await expect(servicio.obtenerUltimaSincronizacion()).resolves.toBe(
      '2026-11-24T19:00:00.000Z',
    );
    await servicio.sincronizar();

    expect(metaRepo.obtener).toHaveBeenCalled();
    expect(sincronizar).toHaveBeenCalledTimes(1);
  });
});
