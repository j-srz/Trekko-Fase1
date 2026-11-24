import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Publico } from '../decorators/publico.decorator';

/**
 * `GET /health` (E-23, módulo common): verifica la conexión a la BD.
 * `SELECT 1` es la única sentencia permitida fuera de repositories/:
 * es un sondeo de infraestructura, no lógica de negocio (decisión B0101-08).
 */
@ApiTags('salud')
@Publico()
@Controller('health')
export class HealthController {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  @ApiOperation({ summary: 'Sondeo de disponibilidad (verifica la BD)' })
  @Get()
  verificar(): Promise<{ status: string }> {
    return this.dataSource
      .query('SELECT 1')
      .then(() => ({ status: 'ok' }))
      .catch(() => {
        throw new ServiceUnavailableException({
          codigo: 'SERVICIO_NO_DISPONIBLE',
          mensaje: 'El servicio no está disponible en este momento.',
        });
      });
  }
}
