import { SetMetadata } from '@nestjs/common';

/** Clave de metadatos que marca una ruta/controlador como público. */
export const METADATA_PUBLICO = 'esPublico';

/**
 * Marca una ruta (o todo un controlador) como pública: el `JwtAuthGuard`
 * global la omite. Todo lo demás exige autenticación por defecto.
 */
export const Publico = (): MethodDecorator & ClassDecorator =>
  SetMetadata(METADATA_PUBLICO, true);
