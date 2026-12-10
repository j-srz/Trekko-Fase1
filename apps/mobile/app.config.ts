import type { ExpoConfig } from 'expo/config';

/**
 * Texto del permiso de ubicación. Debe decir explícitamente que la ubicación
 * se usa SOLO mientras la app está en uso (regla 01 §8 y RNF de privacidad).
 * Se mantiene duplicado aquí porque el manifiesto lo consume Expo antes de que
 * exista el bundle de la app; el mismo texto vive en `src/core/i18n/es.ts`
 * (clave `permisos.ubicacion`) para mostrarlo en la UI cuando se solicite.
 */
const TEXTO_PERMISO_UBICACION =
  'Trekko usa tu ubicación solo mientras usas la app, para mostrarte lugares y rutas cercanas.';

/**
 * Clave de Google Maps (FRONT-05). Se lee de `GOOGLE_MAPS_API_KEY` en tiempo de
 * build (p. ej. secreto de EAS o `.env` local ignorado por git); NUNCA se
 * versiona. Sin clave, el plugin no se registra: Android conserva el provider
 * Google del SDK (sin teselas hasta configurar la clave) e iOS usa Apple Maps.
 */
const CLAVE_GOOGLE_MAPS = process.env.GOOGLE_MAPS_API_KEY?.trim() ?? '';

const PLUGINS_MAPS: NonNullable<ExpoConfig['plugins']> =
  CLAVE_GOOGLE_MAPS.length > 0
    ? [
        [
          'react-native-maps',
          {
            androidGoogleMapsApiKey: CLAVE_GOOGLE_MAPS,
            iosGoogleMapsApiKey: CLAVE_GOOGLE_MAPS,
          },
        ],
      ]
    : [];

/**
 * Solo para builds de prueba contra una API local por HTTP.
 * En producción debe quedar apagado (HTTPS obligatorio).
 */
const PERMITIR_HTTP = process.env.EXPO_PUBLIC_PERMITIR_HTTP === 'true';
const PLUGINS_HTTP: NonNullable<ExpoConfig['plugins']> = PERMITIR_HTTP
  ? [
      [
        'expo-build-properties',
        {
          android: {
            usesCleartextTraffic: true,
            // El APK de prueba no debe romperse por R8/WorkManager.
            enableMinifyInReleaseBuilds: false,
            enableShrinkResourcesInReleaseBuilds: false,
          },
        },
      ],
    ]
  : [];

const config: ExpoConfig = {
  name: 'Trekko',
  slug: 'trekko',
  version: '0.1.0',
  orientation: 'portrait',
  scheme: 'trekko',
  /**
   * App nativa de Fase 1: no hay soporte web (`react-native-web` no está
   * instalado). Declararlo evita que `expo export` intente empaquetar web.
   */
  platforms: ['android', 'ios'],
  // Fase 1: tema claro único (decisión F0101-03).
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'com.trekko.app',
    supportsTablet: true,
    infoPlist: {
      NSLocationWhenInUseUsageDescription: TEXTO_PERMISO_UBICACION,
    },
  },
  android: {
    package: 'com.trekko.app',
    // Solo ubicación en primer plano; nunca ACCESS_BACKGROUND_LOCATION.
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'],
  },
  plugins: ['expo-router', ...PLUGINS_MAPS, ...PLUGINS_HTTP],
  extra: {
    // Proyecto EAS vinculado (creado el 2026-12-09).
    eas: {
      projectId: '3089c3e9-6c98-4b89-b0af-3465b0904224',
    },
    // Solo indica si hay clave; el valor nunca sale al bundle de la app.
    googleMapsHabilitado: CLAVE_GOOGLE_MAPS.length > 0,
  },
  experiments: {
    typedRoutes: true,
  },
};

export default config;
