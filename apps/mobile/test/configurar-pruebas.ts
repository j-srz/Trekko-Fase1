/**
 * Configuración común de Jest (FRONT-01 tarea 7).
 * El mock de safe-area-context es el oficial del paquete: evita depender de la
 * vista nativa al renderizar <Pantalla /> en las pruebas.
 */
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

/**
 * WatermelonDB no tiene puente nativo en Jest (FRONT-03). Las pantallas que
 * muestran la sesión (p. ej. Perfil) importan hooks que, a su vez, importan el
 * motor de sync y con él la instancia de la base local; se sustituye esa
 * instancia para que el módulo se cargue sin tocar `NativeModules`. Las pruebas
 * de datos locales usan dobles de los repositorios, nunca la base real.
 */
jest.mock('@/core/db/database', () => ({
  database: {
    get: jest.fn(() => {
      throw new Error('La base local no está disponible en las pruebas: usa un doble.');
    }),
    batch: jest.fn(),
    write: jest.fn(),
  },
}));
