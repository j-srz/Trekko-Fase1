import { validarAmbiente, type Ambiente } from './env.schema';

/**
 * Configuración tipada de la aplicación (BACK-01 tarea 3).
 * `crearConfiguracion` se registra en ConfigModule.forRoot({ load: [crearConfiguracion] })
 * y recibe el entorno ya validado por zod.
 */
export interface AppConfig {
  entorno: 'development' | 'test' | 'production';
  puerto: number;
  databaseUrl: string;
  jwt: {
    accessSecret: string;
    accessTtlSeg: number;
    refreshTtlDias: number;
    bcryptCost: number;
  };
  corsOrigenes: string[];
  throttle: {
    ttlMs: number;
    limit: number;
    loginLimit: number;
  };
  swaggerHabilitado: boolean;
  itinerario: {
    tarifaKm: number;
    velocidadKmh: number;
    factorRuta: number;
  };
  valhalla: {
    url: string;
    versionRed: string;
  };
  poiBbox: {
    minLat: number;
    minLng: number;
    maxLat: number;
    maxLng: number;
  };
  pasarela?: {
    proveedor: string;
    accessToken?: string;
    webhookSecret?: string;
  };
  seedAdmin?: {
    correo: string;
    password?: string;
  };
}

/** Transforma el entorno validado en la configuración tipada del api. */
export function crearConfiguracion(env?: Ambiente): AppConfig {
  // ConfigModule puede invocar la factory sin argumentos: en ese caso
  // validamos directamente contra process.env (misma validación que al arranque).
  const ambiente = env ?? validarAmbiente(process.env as Record<string, unknown>);

  const corsOrigenes = ambiente.CORS_ORIGINS.split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

  return {
    entorno: ambiente.NODE_ENV,
    puerto: ambiente.PORT,
    databaseUrl: ambiente.DATABASE_URL,
    jwt: {
      accessSecret: ambiente.JWT_ACCESS_SECRET,
      accessTtlSeg: ambiente.JWT_ACCESS_TTL,
      refreshTtlDias: ambiente.REFRESH_TTL_DAYS,
      bcryptCost: ambiente.BCRYPT_COST,
    },
    corsOrigenes,
    throttle: {
      ttlMs: ambiente.THROTTLE_TTL,
      limit: ambiente.THROTTLE_LIMIT,
      loginLimit: ambiente.LOGIN_THROTTLE_LIMIT,
    },
    swaggerHabilitado:
      ambiente.NODE_ENV !== 'production' ? true : ambiente.SWAGGER_ENABLED,
    itinerario: {
      tarifaKm: ambiente.ITINERARIO_TARIFA_KM,
      velocidadKmh: ambiente.ITINERARIO_VELOCIDAD_KMH,
      factorRuta: ambiente.ITINERARIO_FACTOR_RUTA,
    },
    valhalla: {
      url: ambiente.VALHALLA_URL,
      versionRed: ambiente.VALHALLA_VERSION_RED,
    },
    poiBbox: {
      minLat: ambiente.POI_BBOX_MIN_LAT,
      minLng: ambiente.POI_BBOX_MIN_LNG,
      maxLat: ambiente.POI_BBOX_MAX_LAT,
      maxLng: ambiente.POI_BBOX_MAX_LNG,
    },
    pasarela: ambiente.PASARELA
      ? {
          proveedor: ambiente.PASARELA,
          accessToken: ambiente.PASARELA_ACCESS_TOKEN || undefined,
          webhookSecret: ambiente.PASARELA_WEBHOOK_SECRET || undefined,
        }
      : undefined,
    seedAdmin: ambiente.ADMIN_SEED_CORREO
      ? {
          correo: ambiente.ADMIN_SEED_CORREO,
          password: ambiente.ADMIN_SEED_PASSWORD || undefined,
        }
      : undefined,
  };
}
