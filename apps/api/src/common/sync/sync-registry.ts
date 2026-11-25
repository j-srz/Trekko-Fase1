import { Injectable, type OnModuleInit } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';
import { METADATA_SYNC_HANDLER } from './sync-handler.decorator';
import type { SyncHandler } from './sync-handler.interface';

/**
 * Mapa `tipo → handler` (BACK-06 tarea 2).
 *
 * Descubre en el arranque los providers decorados con `@SyncHandler`. Un tipo
 * duplicado o un handler que no implemente `ejecutar()` aborta el arranque:
 * es preferible fallar pronto a despachar operaciones a un handler ambiguo.
 */
@Injectable()
export class SyncRegistry implements OnModuleInit {
  private readonly handlers = new Map<string, SyncHandler>();

  constructor(
    private readonly discovery: DiscoveryService,
    private readonly reflector: Reflector,
  ) {}

  onModuleInit(): void {
    for (const wrapper of this.discovery.getProviders()) {
      const metatype = wrapper.metatype;
      if (!metatype) {
        continue;
      }

      const tipos = this.reflector.get<unknown>(
        METADATA_SYNC_HANDLER,
        metatype,
      );
      if (tipos === undefined) {
        continue;
      }
      if (!esListaDeTipos(tipos)) {
        throw new Error(
          `@SyncHandler inválido en ${metatype.name}: se esperaba una lista de tipos.`,
        );
      }

      const instancia = wrapper.instance as Partial<SyncHandler> | null;
      if (!instancia || typeof instancia.ejecutar !== 'function') {
        throw new Error(
          `El handler de sync ${metatype.name} no implementa ejecutar().`,
        );
      }

      for (const tipo of tipos) {
        if (this.handlers.has(tipo)) {
          throw new Error(
            `Handler de sync duplicado para el tipo "${tipo}" (${metatype.name}).`,
          );
        }
        this.handlers.set(tipo, instancia as SyncHandler);
      }
    }
  }

  /** Handler del tipo, o `undefined` si ningún módulo lo registró. */
  obtener(tipo: string): SyncHandler | undefined {
    return this.handlers.get(tipo);
  }

  /** Tipos registrados (para diagnóstico y pruebas). */
  tipos(): string[] {
    return [...this.handlers.keys()].sort();
  }
}

function esListaDeTipos(valor: unknown): valor is string[] {
  return (
    Array.isArray(valor) &&
    valor.length > 0 &&
    valor.every((tipo) => typeof tipo === 'string' && tipo.trim().length > 0)
  );
}
