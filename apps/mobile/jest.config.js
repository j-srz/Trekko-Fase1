// `jest-expo` ya configura transformIgnorePatterns para pnpm, el entorno nativo
// y el transform de Babel de Expo. Se importa el preset con `require` y se
// expande (en vez de usar la clave `preset`) porque Jest 30 no resuelve el
// preset por nombre ni por ruta absoluta con node_modules aislados de pnpm.
const presetExpo = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  ...presetExpo,
  roots: ['<rootDir>/src', '<rootDir>/test'],
  moduleNameMapper: {
    ...presetExpo.moduleNameMapper,
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFiles: [...(presetExpo.setupFiles ?? []), '<rootDir>/test/configurar-pruebas.ts'],
  clearMocks: true,
};
