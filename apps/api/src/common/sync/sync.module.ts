import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { SyncController } from './sync.controller';
import { SyncRegistry } from './sync-registry';
import { SyncService } from './sync.service';
import { SyncThrottleGuard } from './sync-throttle.guard';
import { SyncOperacionRepository } from './repositories/sync-operacion.repository';

/**
 * Sincronización offline (BACK-06). Los módulos de Fase 2 solo añaden
 * handlers con `@SyncHandler`; este módulo no cambia.
 */
@Module({
  imports: [DiscoveryModule],
  controllers: [SyncController],
  providers: [
    SyncOperacionRepository,
    SyncRegistry,
    SyncService,
    SyncThrottleGuard,
  ],
  exports: [SyncService],
})
export class SyncModule {}
