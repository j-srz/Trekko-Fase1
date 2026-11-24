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

const config: ExpoConfig = {
  name: 'Trekko',
  slug: 'trekko',
  version: '0.1.0',
  orientation: 'portrait',
  scheme: 'trekko',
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
  plugins: ['expo-router'],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
