import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

/** Sondeo de disponibilidad (`GET /health`, contrato E-23). */
@Module({
  controllers: [HealthController],
})
export class HealthModule {}
