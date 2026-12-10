import expoConfig from 'eslint-config-expo/flat.js';

/**
 * Reglas de frontera del móvil (01 §2.2.5 y FRONT-01 tarea 6):
 * `Screen → hook → service → (WatermelonDB | cliente API)`.
 * Las pantallas y los componentes NO pueden importar la capa de red ni la BD
 * local; solo src/core y src/features/<feature>/services pueden hacerlo.
 */
const PATRONES_IMPORTE_PROHIBIDO = [
  {
    group: ['axios', 'axios/*'],
    message:
      'La UI no llama a la red directamente: usa un service de src/features/*/services (01 §2.2.5).',
  },
  {
    group: ['@/core/api', '@/core/api/*', '**/core/api', '**/core/api/*'],
    message:
      'La UI no importa el cliente API: pasa por un hook y un service de src/features/*/services (01 §2.2.5).',
  },
  {
    group: ['@nozbe/watermelondb', '@nozbe/watermelondb/*'],
    message:
      'La UI no importa WatermelonDB: pasa por un hook y un service de src/features/*/services (01 §2.2.5).',
  },
];

export default [
  ...expoConfig,
  {
    ignores: ['android/**', 'ios/**', '.expo/**', 'dist/**', 'coverage/**'],
  },
  {
    files: ['app/**/*.{ts,tsx}', 'src/shared/**/*.{ts,tsx}', 'src/features/**/*.{ts,tsx}'],
    ignores: ['src/features/*/services/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: PATRONES_IMPORTE_PROHIBIDO }],
    },
  },
  {
    // Sin cadenas literales en pantallas: todo el texto sale de core/i18n/es.ts.
    files: ['app/**/*.tsx', 'src/features/*/components/**/*.tsx'],
    rules: {
      'react/jsx-no-literals': [
        'error',
        {
          noStrings: true,
          // Valores técnicos (nombres de ruta y estilos de barra), nunca texto de UI.
          allowedStrings: ['/inicio', 'directorio', 'inicio', 'itinerario', 'mapa', 'perfil', 'dark', 'light'],
        },
      ],
    },
  },
  {
    // Las pruebas necesitan `require()` (fábricas de jest.mock) y APIs de Node.
    // `jest.mock` se declara antes de los imports para que las fábricas puedan
    // referenciar dobles con prefijo `mock` (FRONT-03); Babel las iza igual.
    files: ['test/**/*.{ts,tsx}', 'src/**/__tests__/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
      'import/no-unresolved': 'off',
      'import/first': 'off',
      // Las pruebas de FRONT-03 construyen `ErrorApi` para verificar el mapeo
      // de errores del servicio; el límite de fronteras sigue activo en el código.
      'no-restricted-imports': 'off',
    },
  },
];
