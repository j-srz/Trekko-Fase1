// Núcleo puro: 01 §2.2 R6 prohíbe Node, Nest, React y Expo.
// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**'],
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        module: 'writable',
        require: 'readonly',
        process: 'readonly',
        __dirname: 'readonly',
      },
    },
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'node:*',
                'fs',
                'path',
                'os',
                'crypto',
                'http',
                'https',
                'net',
                'tls',
                'stream',
                'util',
                'url',
                'zlib',
                'child_process',
                'worker_threads',
                'cluster',
                'dgram',
                'dns',
                'events',
                'readline',
                'repl',
                'tty',
                'v8',
                'vm',
                '@nestjs/*',
                'typeorm',
                'pg',
                'react',
                'react-native',
                'react-native-*',
                'expo',
                'expo-*',
                '@expo/*',
              ],
              message:
                'itinerario-core es lógica pura: no puede importar Node, Nest, React ni Expo (01 §2.2 R6).',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'process', message: 'itinerario-core no usa process.' },
        { name: 'Buffer', message: 'itinerario-core no usa Buffer.' },
        { name: 'require', message: 'itinerario-core no usa require.' },
        { name: '__dirname', message: 'itinerario-core no usa __dirname.' },
        { name: '__filename', message: 'itinerario-core no usa __filename.' },
      ],
      'no-console': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
