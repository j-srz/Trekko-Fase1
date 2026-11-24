/**
 * Configuración común de Jest (FRONT-01 tarea 7).
 * El mock de safe-area-context es el oficial del paquete: evita depender de la
 * vista nativa al renderizar <Pantalla /> en las pruebas.
 */
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
