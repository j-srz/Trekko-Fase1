// ESLint 10 (flat config). BACK-01: el script `lint` cubre código y pruebas.
// La verificación de FRONTERAS de módulos vive en /.dependency-cruiser.cjs
// (`pnpm --filter api lint:arch`), no aquí.
// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**'],
  },
  // Config en JS plano (jest.config.js): entorno CommonJS.
  {
    files: ['**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        module: 'writable',
        require: 'readonly',
        process: 'readonly',
      },
    },
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      // 01 §7 "sin console.log": los logs estructurados van por Pino.
      'no-console': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
