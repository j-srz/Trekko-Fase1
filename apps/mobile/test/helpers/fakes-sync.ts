/**
 * Fakes en memoria para probar el motor de sync sin WatermelonDB ni red.
 * Son la implementación de prueba de los puertos de `SyncService`.
 */
import type { CategoriaPublica, MunicipioPublico, PoiDelta } from '@trekko/contracts';

import type { OperacionPendiente } from '@/core/db/repositorios/cola-sync.repo';

/** Cliente HTTP fake: registra rutas/cuerpos y delega en `onGet`/`onPost`. */
export class FakeCliente {
  gets: string[] = [];
  posts: { ruta: string; cuerpo: unknown }[] = [];
  onGet: (ruta: string) => Promise<unknown> = async () => {
    throw new Error('onGet no configurado');
  };
  onPost: (ruta: string, cuerpo: unknown) => Promise<unknown> = async () => {
    throw new Error('onPost no configurado');
  };

  async get<T>(ruta: string): Promise<T> {
    this.gets.push(ruta);
    return (await this.onGet(ruta)) as T;
  }

  async post<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    this.posts.push({ ruta, cuerpo });
    return (await this.onPost(ruta, cuerpo)) as T;
  }
}

export class FakePoiRepo {
  upserts: PoiDelta[] = [];
  eliminados: string[] = [];
  lotes: PoiDelta[][] = [];

  async aplicarDeltas(deltas: PoiDelta[]): Promise<void> {
    this.lotes.push([...deltas]);
    for (const delta of deltas) {
      if (delta.activo) {
        this.upserts.push(delta);
      } else {
        this.eliminados.push(delta.id);
      }
    }
  }
}

export class FakeCatalogoRepo {
  municipios: MunicipioPublico[] = [];
  categorias: CategoriaPublica[] = [];

  async reemplazarMunicipios(municipios: MunicipioPublico[]): Promise<void> {
    this.municipios = municipios;
  }

  async reemplazarCategorias(categorias: CategoriaPublica[]): Promise<void> {
    this.categorias = categorias;
  }
}

export class FakeMetaRepo {
  valores = new Map<string, string>();

  async obtener(clave: string): Promise<string | null> {
    return this.valores.get(clave) ?? null;
  }

  async guardar(clave: string, valor: string): Promise<void> {
    this.valores.set(clave, valor);
  }
}

type EstadoOp = 'pendiente' | 'enviando' | 'ok' | 'rechazada';

export interface OpFake {
  opId: string;
  tipo: string;
  datos: Record<string, unknown>;
  ocurridoEn: number;
  estado: EstadoOp;
  intentos: number;
  ultimoError: string | null;
  creadoEn: number;
}

export class FakeColaSyncRepo {
  private ops = new Map<string, OpFake>();
  private secuencia = 0;

  async encolar(tipo: string, datos: Record<string, unknown>): Promise<string> {
    this.secuencia += 1;
    const opId = `op-${this.secuencia}`;
    const ahora = Date.now();
    this.ops.set(opId, {
      opId,
      tipo,
      datos,
      ocurridoEn: ahora,
      estado: 'pendiente',
      intentos: 0,
      ultimoError: null,
      creadoEn: ahora,
    });
    return opId;
  }

  async obtenerPendientes(limite: number): Promise<OperacionPendiente[]> {
    return [...this.ops.values()]
      .filter((o) => o.estado === 'pendiente')
      .sort((a, b) => a.creadoEn - b.creadoEn)
      .slice(0, limite)
      .map((o) => ({ opId: o.opId, tipo: o.tipo, datos: o.datos, ocurridoEn: o.ocurridoEn, intentos: o.intentos }));
  }

  async marcarEnviando(opIds: string[]): Promise<void> {
    for (const id of opIds) {
      const op = this.ops.get(id);
      if (op) op.estado = 'enviando';
    }
  }

  async marcarOk(opIds: string[]): Promise<void> {
    for (const id of opIds) {
      const op = this.ops.get(id);
      if (op) {
        op.estado = 'ok';
        op.ultimoError = null;
      }
    }
  }

  async marcarRechazada(opId: string, motivo: string): Promise<void> {
    const op = this.ops.get(opId);
    if (op) {
      op.estado = 'rechazada';
      op.ultimoError = motivo;
    }
  }

  async marcarErrorReintentar(opIds: string[], error: string): Promise<void> {
    for (const id of opIds) {
      const op = this.ops.get(id);
      if (op) {
        op.estado = 'pendiente';
        op.intentos += 1;
        op.ultimoError = error;
      }
    }
  }

  /** Cancela una operación aún pendiente (FRONT-06). */
  async cancelar(opId: string): Promise<void> {
    const op = this.ops.get(opId);
    if (op && op.estado === 'pendiente') {
      this.ops.delete(opId);
    }
  }

  estadoDe(opId: string): OpFake | undefined {
    return this.ops.get(opId);
  }
}

/** Dependencias fake de `SyncService`, listas para inyectar. */
export function crearDepsSync() {
  return {
    clienteApi: new FakeCliente(),
    poiRepo: new FakePoiRepo(),
    catalogoRepo: new FakeCatalogoRepo(),
    colaSyncRepo: new FakeColaSyncRepo(),
    metaRepo: new FakeMetaRepo(),
  };
}

let contadorDelta = 0;

/** Fixture de un `PoiDelta` válido, con sobreescritura parcial. */
export function crearDelta(parcial: Partial<PoiDelta> = {}): PoiDelta {
  contadorDelta += 1;
  const id = parcial.id ?? `poi-${contadorDelta}`;
  return {
    id,
    nombre: parcial.nombre ?? `POI ${contadorDelta}`,
    categoria: parcial.categoria ?? { id: 1, slug: 'comida', nombre: 'Comida' },
    municipioId: parcial.municipioId ?? 1,
    destinoId: parcial.destinoId ?? 1,
    esEjemplo: parcial.esEjemplo ?? false,
    ubicacion: parcial.ubicacion ?? { lat: 21.88, lng: -102.29 },
    costoPromedio: parcial.costoPromedio ?? 100,
    destacado: parcial.destacado ?? false,
    puntuacionVisible: parcial.puntuacionVisible ?? null,
    numResenas: parcial.numResenas ?? 0,
    enlaces: parcial.enlaces ?? {},
    abiertoAhora: parcial.abiertoAhora ?? null,
    activo: parcial.activo ?? true,
    actualizadoEn: parcial.actualizadoEn ?? '2026-11-24T10:00:00.000Z',
  };
}
