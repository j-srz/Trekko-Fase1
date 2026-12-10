import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../config/configuration';
import { TrasladoRepository } from './repositories/traslado.repository';
import { TrasladosService, type OpcionesTraslados } from './services/traslados.service';
import { ValhallaClient, type ClienteValhalla } from './services/valhalla.client';
import { CLIENTE_VALHALLA, OPCIONES_TRASLADOS } from './tokens';

/**
 * Módulo de traslados (OLA-3-B2). No tiene controladores: el worker se invoca
 * con la CLI `cli:traslados` o desde un job, nunca en la petición del usuario.
 *
 * B3 lo importa para leer `traslado` al generar itinerarios. No se registra en
 * `AppModule` en este bloque (ese archivo no pertenece al alcance de B2).
 */
@Module({
  providers: [
    TrasladoRepository,
    {
      provide: CLIENTE_VALHALLA,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>): ClienteValhalla => {
        const valhalla = config.get('valhalla', { infer: true });
        return new ValhallaClient({ baseUrl: valhalla.url });
      },
    },
    {
      provide: OPCIONES_TRASLADOS,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>): OpcionesTraslados => {
        const valhalla = config.get('valhalla', { infer: true });
        return { versionRed: valhalla.versionRed };
      },
    },
    {
      provide: TrasladosService,
      inject: [TrasladoRepository, CLIENTE_VALHALLA, OPCIONES_TRASLADOS],
      useFactory: (
        repositorio: TrasladoRepository,
        cliente: ClienteValhalla,
        opciones: OpcionesTraslados,
      ): TrasladosService =>
        new TrasladosService(repositorio, cliente, opciones),
    },
  ],
  exports: [TrasladosService],
})
export class TrasladosModule {}
