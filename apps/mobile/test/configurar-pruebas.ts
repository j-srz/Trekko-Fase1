/**
 * Configuración común de Jest (FRONT-01 tarea 7).
 * El mock de safe-area-context es el oficial del paquete: evita depender de la
 * vista nativa al renderizar <Pantalla /> en las pruebas.
 */
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

/**
 * NetInfo no tiene módulo nativo en Jest (FRONT-04). Se usa el doble oficial de
 * la librería; las pruebas que necesitan un estado concreto lo inyectan en el
 * hook (`conectado`) en vez de depender del evento nativo.
 */
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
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
