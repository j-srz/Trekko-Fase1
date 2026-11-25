/**
 * API pública de la sincronización offline (BACK-06).
 * Los módulos de negocio solo necesitan `@SyncHandler` y los tipos de contexto.
 */
export { SyncModule } from './sync.module';
export { SyncService } from './sync.service';
export { SyncHandler, METADATA_SYNC_HANDLER } from './sync-handler.decorator';
export type {
  ContextoSync,
  GestorTransaccional,
  ResultadoHandlerSync,
  SyncHandler as ContratoSyncHandler,
} from './sync-handler.interface';
