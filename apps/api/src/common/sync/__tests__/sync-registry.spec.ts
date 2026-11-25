import type { DiscoveryService, Reflector } from '@nestjs/core';
import { METADATA_SYNC_HANDLER, SyncHandler } from '../sync-handler.decorator';
import type { SyncHandler as ContratoSyncHandler } from '../sync-handler.interface';
import { SyncRegistry } from '../sync-registry';

class HandlerEjemplo implements ContratoSyncHandler {
  async ejecutar(): Promise<Record<string, unknown>> {
    return {};
  }
}

class HandlerSinEjecutar {}

class ProviderNormal {}

interface WrapperFalso {
  metatype?: unknown;
  instance: unknown;
}

function crearRegistry(
  proveedores: WrapperFalso[],
  metadata: Map<unknown, unknown>,
): SyncRegistry {
  const discovery = {
    getProviders: () => proveedores,
  } as unknown as DiscoveryService;
  const reflector = {
    get: (_clave: unknown, destino: unknown) => metadata.get(destino),
  } as unknown as Reflector;
  return new SyncRegistry(discovery, reflector);
}

describe('SyncRegistry', () => {
  it('registra todos los tipos de un handler decorado', () => {
    const instancia = new HandlerEjemplo();
    const registry = crearRegistry(
      [{ metatype: HandlerEjemplo, instance: instancia }],
      new Map([
        [
          HandlerEjemplo,
          ['itinerario.guardar', 'itinerario.eliminar'] as const,
        ],
      ]),
    );

    registry.onModuleInit();

    expect(registry.obtener('itinerario.guardar')).toBe(instancia);
    expect(registry.obtener('itinerario.eliminar')).toBe(instancia);
    expect(registry.tipos()).toEqual([
      'itinerario.eliminar',
      'itinerario.guardar',
    ]);
  });

  it('ignora providers sin la metadata de sync', () => {
    const registry = crearRegistry(
      [{ metatype: ProviderNormal, instance: new ProviderNormal() }],
      new Map(),
    );

    registry.onModuleInit();

    expect(registry.tipos()).toEqual([]);
    expect(registry.obtener('itinerario.guardar')).toBeUndefined();
  });

  it('falla al arrancar si dos handlers registran el mismo tipo', () => {
    const registry = crearRegistry(
      [
        { metatype: HandlerEjemplo, instance: new HandlerEjemplo() },
        { metatype: HandlerSinEjecutar, instance: new HandlerEjemplo() },
      ],
      new Map([
        [HandlerEjemplo, ['duplicado.x']],
        [HandlerSinEjecutar, ['duplicado.x']],
      ]),
    );

    expect(() => registry.onModuleInit()).toThrow(/duplicado/i);
  });

  it('falla si el provider decorado no implementa ejecutar()', () => {
    const registry = crearRegistry(
      [{ metatype: HandlerSinEjecutar, instance: new HandlerSinEjecutar() }],
      new Map([[HandlerSinEjecutar, ['tipo.x']]]),
    );

    expect(() => registry.onModuleInit()).toThrow(/ejecutar/);
  });

  it('falla si la metadata no es una lista de tipos', () => {
    const registry = crearRegistry(
      [{ metatype: HandlerEjemplo, instance: new HandlerEjemplo() }],
      new Map([[HandlerEjemplo, 'itinerario.guardar']]),
    );

    expect(() => registry.onModuleInit()).toThrow(/inválido/i);
  });
});

describe('@SyncHandler', () => {
  it('guarda la lista de tipos en la metadata', () => {
    @SyncHandler('a.x', 'a.y')
    class Doble {}

    expect(Reflect.getMetadata(METADATA_SYNC_HANDLER, Doble)).toEqual([
      'a.x',
      'a.y',
    ]);
  });

  it('exige al menos un tipo', () => {
    expect(() => SyncHandler()).toThrow(/al menos un tipo/i);
  });

  it('rechaza tipos vacíos', () => {
    expect(() => SyncHandler('a.x', '  ')).toThrow(/vacíos/i);
  });
});
