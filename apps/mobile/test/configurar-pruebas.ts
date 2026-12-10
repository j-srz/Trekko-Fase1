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
    write: jest.fn(async (escritura: () => Promise<void>) => escritura()),
  },
}));

/**
 * `expo-location` no tiene módulo nativo en Jest (FRONT-05). Se simula un
 * permiso sin decidir: la pantalla del mapa muestra la tarjeta explicativa y no
 * abre ningún diálogo. Las pruebas de ubicación inyectan un doble propio.
 */
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({
    granted: false,
    canAskAgain: true,
    status: 'undetermined',
  })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({
    granted: false,
    canAskAgain: true,
    status: 'undetermined',
  })),
  hasServicesEnabledAsync: jest.fn(async () => true),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 21.8798228, longitude: -102.2960467 },
  })),
}));

/**
 * `react-native-maps` no se puede montar en Jest (FRONT-05). El doble conserva
 * `testID`, etiquetas accesibles, `onPress` y los hijos, suficiente para probar
 * pines, grupos y la hoja sin un mapa nativo.
 */
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');

  const MapaFalso = React.forwardRef(function MapaFalso(
    props: { testID?: string; style?: unknown; children?: unknown },
    ref: unknown,
  ) {
    React.useImperativeHandle(ref, () => ({
      animateToRegion: jest.fn(),
    }));
    return React.createElement(
      View,
      { style: props.style, testID: props.testID },
      props.children,
    );
  });

  const MarcadorFalso = function MarcadorFalso(props: {
    testID?: string;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    onPress?: () => void;
    children?: unknown;
  }) {
    return React.createElement(
      View,
      {
        accessible: true,
        accessibilityHint: props.accessibilityHint,
        accessibilityLabel: props.accessibilityLabel,
        onPress: props.onPress,
        testID: props.testID,
      },
      props.children,
    );
  };

  /**
   * Polyline (Ola 3): conserva `coordinates` serializadas en la etiqueta para
   * que las pruebas verifiquen el trazo real o la línea recta de respaldo.
   */
  const LineaFalsa = function LineaFalsa(props: {
    testID?: string;
    coordinates?: unknown;
  }) {
    return React.createElement(View, {
      accessibilityLabel: `polyline:${JSON.stringify(props.coordinates ?? [])}`,
      testID: props.testID,
    });
  };

  return {
    __esModule: true,
    default: MapaFalso,
    Marker: MarcadorFalso,
    Polyline: LineaFalsa,
    PROVIDER_DEFAULT: undefined,
    PROVIDER_GOOGLE: 'google',
  };
});
