import { Body, Controller, Post } from '@nestjs/common';
import type { INestApplication, Type } from '@nestjs/common';
import { IsNotEmpty, IsString } from 'class-validator';
import { Publico } from '../src/common/decorators/publico.decorator';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * DTO efímero SOLO para probar la validación global (BACK-01 tarea 11).
 * Los endpoints reales llegan con sus módulos (BACK-02…); este controlador
 * se declara dentro del test y nunca se registra en src (decisión B0101-19).
 */
class PruebaDto {
  @IsString()
  @IsNotEmpty()
  nombre!: string;
}

@Publico()
@Controller('prueba')
class PruebaController {
  @Post()
  crear(@Body() dto: PruebaDto): PruebaDto {
    return dto;
  }
}

describe('Validación global (400 DATOS_INVALIDOS)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await crearAppPruebas([PruebaController as Type<unknown>]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rechaza un campo desconocido con 400 y formato del contrato', async () => {
    const respuesta = await cliente(app)
      .post('/prueba')
      .send({ nombre: 'ejemplo', campoExtra: 1 });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.statusCode).toBe(400);
    expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
    expect(respuesta.body.mensaje).toBe('Los datos enviados no son válidos.');
    expect(typeof respuesta.body.requestId).toBe('string');
    expect(respuesta.body.detalles).toEqual([
      expect.objectContaining({ campo: 'campoExtra' }),
    ]);
    // Nunca se expone stack ni internals.
    expect(respuesta.body.stack).toBeUndefined();
  });

  it('acepta un cuerpo válido sin campos extra', async () => {
    const respuesta = await cliente(app)
      .post('/prueba')
      .send({ nombre: 'ejemplo' });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toEqual({ nombre: 'ejemplo' });
  });

  it('una ruta inexistente responde 404 NO_ENCONTRADO del contrato', async () => {
    const respuesta = await cliente(app).get('/inexistente');

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.codigo).toBe('NO_ENCONTRADO');
    expect(typeof respuesta.body.requestId).toBe('string');
  });
});
