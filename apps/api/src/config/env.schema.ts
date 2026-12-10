import { z } from 'zod';

/**
 * Esquema zod de las variables de entorno de Fase 1 (01 §5 + decisión B0101-03).
 * El arranque falla con un mensaje claro si falta una variable requerida
 * (BACK-01 tarea 3).
 *
 * Matriz aprobada por el humano (2026-11-24):
 * - Requeridas: DATABASE_URL, JWT_ACCESS_SECRET, CORS_ORIGINS, THROTTLE_TTL, THROTTLE_LIMIT.
 * - Con default de la spec: PORT, JWT_ACCESS_TTL, REFRESH_TTL_DAYS, BCRYPT_COST,
 *   LOGIN_THROTTLE_LIMIT, ITINERARIO_*.
 * - Opcionales (pasos F1 posteriores): PASARELA*, ADMIN_SEED_*,
 *   TEST_DATABASE_URL (solo migraciones/pruebas) y SWAGGER_ENABLED.
 * - Excluidas por ser Fase 2: GRUPO_SECRET_KEY, STORAGE_*, EXPO_PUSH_*, GOOGLE_MAPS_API_KEY.
 */

/** Booleano en texto: acepta exactamente 'true' o 'false'. */
const booleano = z
  .enum(['true', 'false'])
  .transform((valor) => valor === 'true');

/** Entero positivo en milisegundos (THROTTLE_TTL). */
const msPositivo = z.coerce.number().int().min(1);

/**
 * Extensión oficial del estado de Aguascalientes (INEGI, Marco Geoestadístico;
 * ver docs/DECISIONES.md B0105-01). Se exporta para que la CLI del importador
 * aplique la misma caja sin depender de toda la configuración del API.
 */
export const POI_BBOX_POR_DEFECTO = {
  minLat: 21.622266,
  minLng: -102.874177,
  maxLat: 22.45959,
  maxLng: -101.835289,
} as const;

/**
 * Valhalla (OLA-3-B1/B2). El worker de traslados corre fuera de la petición y
 * en desarrollo habla con el contenedor por el loopback publicado; en
 * producción, por el alias interno de Compose (`http://valhalla:8002`).
 * `VALHALLA_VERSION_RED` identifica el extracto (`infra/valhalla/extracto.json`).
 */
export const VALHALLA_URL_POR_DEFECTO = 'http://127.0.0.1:8002';
export const VALHALLA_VERSION_RED_POR_DEFECTO = 'osm-2026-12-10';

export const esquemaAmbiente = z.object({
  // Ejecución
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  // Base de datos (TEST_DATABASE_URL solo la usan las migraciones y las pruebas)
  DATABASE_URL: z.url({
    message: 'DATABASE_URL debe ser una URL postgresql:// válida',
  }),
  TEST_DATABASE_URL: z.url({ message: 'TEST_DATABASE_URL debe ser una URL válida' }).optional(),

  // Auth: el secreto de acceso es largo por seguridad (>= 32 caracteres)
  JWT_ACCESS_SECRET: z.string().min(32, {
    message: 'JWT_ACCESS_SECRET debe tener al menos 32 caracteres',
  }),
  JWT_ACCESS_TTL: z.coerce.number().int().min(60).default(900),
  REFRESH_TTL_DAYS: z.coerce.number().int().min(1).default(30),
  BCRYPT_COST: z.coerce.number().int().min(10).max(15).default(12),

  // HTTP
  CORS_ORIGINS: z
    .string()
    .min(1, { message: 'CORS_ORIGINS es obligatoria (lista separada por comas)' })
    .refine(
      (valor) =>
        valor
          .split(',')
          .every((origen) => origen.trim() !== '*'),
      { message: "CORS_ORIGINS no puede contener el comodín '*'" },
    ),
  THROTTLE_TTL: msPositivo,
  THROTTLE_LIMIT: z.coerce.number().int().min(1),
  LOGIN_THROTTLE_LIMIT: z.coerce.number().int().min(1).default(5),

  // Swagger: deshabilitado en production salvo SWAGGER_ENABLED=true
  SWAGGER_ENABLED: booleano.default(false),

  // Motor de itinerarios (D-05)
  ITINERARIO_TARIFA_KM: z.coerce.number().positive().default(5),
  ITINERARIO_VELOCIDAD_KMH: z.coerce.number().positive().default(40),
  ITINERARIO_FACTOR_RUTA: z.coerce.number().positive().default(1.3),

  // Valhalla (OLA-3): solo lo usa el worker de traslados, nunca la petición.
  VALHALLA_URL: z
    .url({ message: 'VALHALLA_URL debe ser una URL http(s) válida' })
    .default(VALHALLA_URL_POR_DEFECTO),
  VALHALLA_VERSION_RED: z
    .string()
    .min(1, { message: 'VALHALLA_VERSION_RED no puede estar vacía' })
    .default(VALHALLA_VERSION_RED_POR_DEFECTO),

  // Caja geográfica para altas de POIs del panel interno (BACK-05).
  // Valores por defecto: extensión oficial del estado de Aguascalientes
  // (INEGI, Marco Geoestadístico; ver docs/DECISIONES.md B0105-01).
  POI_BBOX_MIN_LAT: z.coerce
    .number()
    .min(-90)
    .max(90)
    .default(POI_BBOX_POR_DEFECTO.minLat),
  POI_BBOX_MIN_LNG: z.coerce
    .number()
    .min(-180)
    .max(180)
    .default(POI_BBOX_POR_DEFECTO.minLng),
  POI_BBOX_MAX_LAT: z.coerce
    .number()
    .min(-90)
    .max(90)
    .default(POI_BBOX_POR_DEFECTO.maxLat),
  POI_BBOX_MAX_LNG: z.coerce
    .number()
    .min(-180)
    .max(180)
    .default(POI_BBOX_POR_DEFECTO.maxLng),

  // Pasarela de pagos (BACK-05; D-11)
  PASARELA: z.string().min(1).optional(),
  PASARELA_ACCESS_TOKEN: z.string().optional(),
  PASARELA_WEBHOOK_SECRET: z.string().optional(),

  // Seed de administrador (DB-03; nunca valores reales en el repo)
  ADMIN_SEED_CORREO: z.email().optional(),
  ADMIN_SEED_PASSWORD: z.string().optional(),
}).refine(
  (ambiente) =>
    ambiente.POI_BBOX_MIN_LAT < ambiente.POI_BBOX_MAX_LAT &&
    ambiente.POI_BBOX_MIN_LNG < ambiente.POI_BBOX_MAX_LNG,
  {
    message:
      'POI_BBOX_MIN_LAT/MIN_LNG deben ser menores que POI_BBOX_MAX_LAT/MAX_LNG',
    path: ['POI_BBOX_MIN_LAT'],
  },
);

export type Ambiente = z.infer<typeof esquemaAmbiente>;

/** Detecta si una variable falta por completo (ausente, vacía o undefined). */
function faltaLaVariable(valor: unknown): boolean {
  return valor === undefined || valor === null || valor === '';
}

/**
 * Validación usada por ConfigModule.forRoot({ validate }).
 * Falla con un mensaje en español, variable por variable, y detiene el arranque.
 */
export function validarAmbiente(sinValidar: Record<string, unknown>): Ambiente {
  const resultado = esquemaAmbiente.safeParse(sinValidar);

  if (!resultado.success) {
    const lineas = resultado.error.issues.map((issue) => {
      const ruta = issue.path.map(String).join('.') || '(raíz)';
      const crudo = ruta
        .split('.')
        .reduce<unknown>(
          (acc, clave) =>
            acc !== null && typeof acc === 'object'
              ? (acc as Record<string, unknown>)[clave]
              : undefined,
          sinValidar,
        );
      return faltaLaVariable(crudo)
        ? `  - falta la variable ${ruta}`
        : `  - ${ruta}: ${issue.message}`;
    });

    // Mensaje claro por stderr antes de que exista cualquier logger.
    process.stderr.write(
      'Configuración de entorno inválida; el arranque se detiene.\n' +
        `${lineas.join('\n')}\n`,
    );

    throw new Error(
      'Configuración de entorno inválida. Revisa apps/api/.env ' +
        '(copia de apps/api/.env.example).',
    );
  }

  return resultado.data;
}
