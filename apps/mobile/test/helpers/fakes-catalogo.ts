/**
 * Dobles del catálogo para las pruebas de FRONT-04. No tocan WatermelonDB ni
 * la red: implementan `ServicioCatalogo` en memoria.
 */
import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import type { ServicioCatalogo } from '@/features/catalogo/services/catalogo.service';
import type { PoiVista } from '@/features/catalogo/types';

let contador = 0;

export function crearPoiVista(parcial: Partial<PoiVista> = {}): PoiVista {
  contador += 1;
  return {
    id: parcial.id ?? `poi-${contador}`,
    tipo: parcial.tipo ?? 'lugar',
    nombre: parcial.nombre ?? `Lugar ${contador}`,
    categoria: parcial.categoria ?? { id: 1, slug: 'comida', nombre: 'Comida' },
    municipioId: parcial.municipioId ?? 1,
    destinoId: parcial.destinoId ?? 1,
    ubicacion: parcial.ubicacion ?? { lat: 21.88, lng: -102.29 },
    costoPromedio: parcial.costoPromedio ?? 120,
    destacado: parcial.destacado ?? false,
    esEjemplo: parcial.esEjemplo ?? false,
    puntuacionVisible: parcial.puntuacionVisible ?? null,
    numResenas: parcial.numResenas ?? 0,
    enlaces: parcial.enlaces ?? {},
    descripcion: parcial.descripcion ?? null,
    direccion: parcial.direccion ?? null,
    horario: parcial.horario ?? null,
    contacto: parcial.contacto ?? null,
    contactoOrigen: parcial.contactoOrigen ?? null,
    fotos: parcial.fotos ?? [],
    duracionVisitaMin: parcial.duracionVisitaMin ?? null,
    puntoSeguro: parcial.puntoSeguro ?? null,
    negocio: parcial.negocio ?? null,
  };
}

export function crearCategoria(
  parcial: Partial<CategoriaPublica> = {},
): CategoriaPublica {
  return {
    id: parcial.id ?? 1,
    slug: parcial.slug ?? 'comida',
    nombre: parcial.nombre ?? 'Comida',
    tipoGasto: parcial.tipoGasto ?? 'comida',
    icono: parcial.icono ?? null,
  };
}

export function crearMunicipio(
  parcial: Partial<MunicipioPublico> = {},
): MunicipioPublico {
  return {
    id: parcial.id ?? 1,
    clave: parcial.clave ?? 'aguascalientes',
    nombre: parcial.nombre ?? 'Aguascalientes',
    esPuebloMagico: parcial.esPuebloMagico ?? false,
    centroide: parcial.centroide ?? { lat: 21.88, lng: -102.29 },
  };
}

export class FakeServicioCatalogo implements ServicioCatalogo {
  pois: PoiVista[];
  detalle: PoiVista | null = null;
  categorias: CategoriaPublica[] = [crearCategoria()];
  municipios: MunicipioPublico[] = [crearMunicipio()];
  ultima: string | null = '2026-11-24T18:05:00.000Z';
  errorSincronizar: unknown = null;
  errorActualizar: unknown = null;
  sincronizar = jest.fn(async (): Promise<void> => {
    if (this.errorSincronizar !== null) {
      throw this.errorSincronizar;
    }
    this.ultima = '2026-11-24T19:00:00.000Z';
  });
  actualizarPoi = jest.fn(async (id: string): Promise<PoiVista | null> => {
    if (this.errorActualizar !== null) {
      throw this.errorActualizar;
    }
    if (this.detalle !== null) {
      const indice = this.pois.findIndex((poi) => poi.id === id);
      if (indice >= 0) {
        this.pois[indice] = this.detalle;
      } else {
        this.pois = [...this.pois, this.detalle];
      }
      this.emitir();
      return this.detalle;
    }
    return this.pois.find((poi) => poi.id === id) ?? null;
  });

  private oyentes: ((pois: PoiVista[]) => void)[] = [];

  constructor(pois: PoiVista[] = []) {
    this.pois = pois;
  }

  observarPois(oyente: (pois: PoiVista[]) => void): () => void {
    this.oyentes.push(oyente);
    oyente(this.pois);
    return () => {
      this.oyentes = this.oyentes.filter((registrado) => registrado !== oyente);
    };
  }

  emitir(): void {
    for (const oyente of this.oyentes) {
      oyente(this.pois);
    }
  }

  async obtenerPoi(id: string): Promise<PoiVista | null> {
    return this.pois.find((poi) => poi.id === id) ?? null;
  }

  async obtenerCategorias(): Promise<CategoriaPublica[]> {
    return this.categorias;
  }

  async obtenerMunicipios(): Promise<MunicipioPublico[]> {
    return this.municipios;
  }

  async obtenerUltimaSincronizacion(): Promise<string | null> {
    return this.ultima;
  }
}
