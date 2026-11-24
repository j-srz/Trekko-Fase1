import { crearConfiguracion } from '../configuration';
import { validarAmbiente } from '../env.schema';

/** Entorno válido mínimo (las requeridas sin default). */
function entornoValido(): Record<string, unknown> {
  return {
    DATABASE_URL: 'postgresql://postgres:x@127.0.0.1:5432/trekko_dev',
    JWT_ACCESS_SECRET: 's'.repeat(48),
    CORS_ORIGINS: 'http://localhost:19006',
    THROTTLE_TTL: '60000',
    THROTTLE_LIMIT: '100',
  };
}

describe('validarAmbiente (zod)', () => {
  let stderr: jest.SpyInstance;

  beforeEach(() => {
    stderr = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    stderr.mockRestore();
  });

  it('acepta un entorno válido y aplica los defaults de la spec', () => {
    const ambiente = validarAmbiente(entornoValido());

    expect(ambiente.NODE_ENV).toBe('development');
    expect(ambiente.PORT).toBe(3000);
    expect(ambiente.JWT_ACCESS_TTL).toBe(900);
    expect(ambiente.REFRESH_TTL_DAYS).toBe(30);
    expect(ambiente.BCRYPT_COST).toBe(12);
    expect(ambiente.LOGIN_THROTTLE_LIMIT).toBe(5);
    expect(ambiente.ITINERARIO_TARIFA_KM).toBe(5);
    expect(ambiente.ITINERARIO_VELOCIDAD_KMH).toBe(40);
    expect(ambiente.ITINERARIO_FACTOR_RUTA).toBe(1.3);
    expect(ambiente.SWAGGER_ENABLED).toBe(false);
  });

  it('falla con mensaje claro variable por variable cuando falta una requerida', () => {
    const incompleto = entornoValido();
    delete incompleto['JWT_ACCESS_SECRET'];

    expect(() => validarAmbiente(incompleto)).toThrow(
      /Configuración de entorno inválida/,
    );

    const salida = stderr.mock.calls.flat().join(' ');
    expect(salida).toContain('falta la variable JWT_ACCESS_SECRET');
  });

  it('enumera todas las requeridas que faltan', () => {
    expect(() => validarAmbiente({})).toThrow(
      /Configuración de entorno inválida/,
    );

    const salida = stderr.mock.calls.flat().join(' ');
    expect(salida).toContain('DATABASE_URL');
    expect(salida).toContain('JWT_ACCESS_SECRET');
    expect(salida).toContain('CORS_ORIGINS');
    expect(salida).toContain('THROTTLE_TTL');
    expect(salida).toContain('THROTTLE_LIMIT');
  });

  it("rechaza CORS_ORIGINS con el comodín '*'", () => {
    const conComodin = entornoValido();
    conComodin['CORS_ORIGINS'] = '*';

    expect(() => validarAmbiente(conComodin)).toThrow(
      /Configuración de entorno inválida/,
    );
    expect(stderr.mock.calls.flat().join(' ')).toContain('CORS_ORIGINS');
  });

  it('rechaza un JWT_ACCESS_SECRET corto', () => {
    const corto = entornoValido();
    corto['JWT_ACCESS_SECRET'] = 'demasiado-corto';

    expect(() => validarAmbiente(corto)).toThrow(
      /Configuración de entorno inválida/,
    );
    expect(stderr.mock.calls.flat().join(' ')).toContain('JWT_ACCESS_SECRET');
  });

  it('TEST_DATABASE_URL es opcional (solo migraciones/pruebas)', () => {
    expect(() => validarAmbiente(entornoValido())).not.toThrow();
  });
});

describe('crearConfiguracion (configuration.ts)', () => {
  it('habilita Swagger fuera de production', () => {
    const config = crearConfiguracion(
      validarAmbiente({ ...entornoValido(), NODE_ENV: 'development' }),
    );
    expect(config.swaggerHabilitado).toBe(true);
  });

  it('deshabilita Swagger en production salvo SWAGGER_ENABLED=true', () => {
    const prod = validarAmbiente({
      ...entornoValido(),
      NODE_ENV: 'production',
    });
    expect(crearConfiguracion(prod).swaggerHabilitado).toBe(false);

    const prodConSwagger = validarAmbiente({
      ...entornoValido(),
      NODE_ENV: 'production',
      SWAGGER_ENABLED: 'true',
    });
    expect(crearConfiguracion(prodConSwagger).swaggerHabilitado).toBe(true);
  });

  it('parsea CORS_ORIGINS a lista sin espacios ni vacíos', () => {
    const config = crearConfiguracion(
      validarAmbiente({
        ...entornoValido(),
        CORS_ORIGINS: 'http://a.example, http://b.example,',
      }),
    );
    expect(config.corsOrigenes).toEqual([
      'http://a.example',
      'http://b.example',
    ]);
  });

  it('sin argumento valida contra process.env (uso de ConfigFactory)', () => {
    const secreto = process.env.JWT_ACCESS_SECRET;
    process.env.JWT_ACCESS_SECRET = 'x'.repeat(40);
    try {
      const config = crearConfiguracion();
      expect(config.puerto).toBe(3000);
      expect(config.throttle.limit).toBeGreaterThan(0);
    } finally {
      process.env.JWT_ACCESS_SECRET = secreto;
    }
  });
});
