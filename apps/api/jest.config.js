/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Unitarias junto a su código (§2.1) + e2e con Supertest en test/.
  roots: ['<rootDir>/src', '<rootDir>/test'],
  testMatch: ['**/*.e2e-spec.ts', '**/__tests__/**/*.spec.ts'],
  // Orden: reflect-metadata antes de cualquier decorador; .env local;
  // las e2e de API apuntan a la BD de pruebas (setup-e2e).
  setupFiles: [
    'reflect-metadata',
    'dotenv/config',
    '<rootDir>/test/setup-e2e.ts',
  ],
  clearMocks: true,
  testTimeout: 120000,
};
