import { Logger } from '@nestjs/common';
import type { Logger as LoggerTypeOrm } from 'typeorm';

/**
 * Logger de TypeORM que NUNCA registra los parámetros de una consulta
 * (BACK-07, pendiente de BACK-02/BACK-05).
 *
 * `logging: ['error']` por sí solo imprime la consulta fallida con sus valores;
 * un `INSERT` de usuario podría exponer un hash bcrypt. Este logger conserva el
 * SQL (con marcadores `$1`, `$2`…) y el mensaje del error, pero descarta
 * `parameters`.
 */
export class TypeOrmLoggerRedactado implements LoggerTypeOrm {
  private readonly logger = new Logger('TypeORM');

  logQuery(): void {
    // Deliberadamente vacío: las consultas exitosas no se registran.
  }

  logQueryError(error: string | Error, query: string): void {
    const mensaje = redactarSecretos(
      error instanceof Error ? error.message : error,
    );
    this.logger.error(`Error de consulta: ${mensaje} | SQL: ${query}`);
  }

  logQuerySlow(tiempoMs: number, query: string): void {
    this.logger.warn(`Consulta lenta (${tiempoMs} ms): ${query}`);
  }

  logSchemaBuild(mensaje: string): void {
    this.logger.log(mensaje);
  }

  logMigration(mensaje: string): void {
    this.logger.log(mensaje);
  }

  log(nivel: 'log' | 'info' | 'warn', mensaje: unknown): void {
    const texto =
      typeof mensaje === 'string' ? mensaje : JSON.stringify(mensaje);
    if (nivel === 'warn') {
      this.logger.warn(texto);
    } else {
      this.logger.log(texto);
    }
  }
}

/**
 * El mensaje del driver puede incluir valores de la fila (p. ej. un hash
 * bcrypt en un error de constraint inesperado). Se redacta cualquier hash
 * bcrypt antes de escribirlo en el log.
 */
export function redactarSecretos(mensaje: string): string {
  return mensaje.replace(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/g, '[HASH_REDACTADO]');
}
