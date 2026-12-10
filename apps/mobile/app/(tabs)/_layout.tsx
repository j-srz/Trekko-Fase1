import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Tabs } from 'expo-router';

import { cadenas } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

export const unstable_settings = {
  initialRouteName: 'inicio',
};

/**
 * Pestañas del diseño UI-01 (Figma): Inicio, Directorio, Itinerario en la
 * píldora y Cuenta (perfil) circular. El Mapa ya no es pestaña: se abre desde
 * Inicio y Directorio (decisión UI-01-02). Se exporta para las pruebas.
 */
export const PESTANAS = [
  { nombre: 'inicio', etiqueta: cadenas.pestanas.inicio, icono: 'home-outline' },
  { nombre: 'directorio', etiqueta: cadenas.pestanas.directorio, icono: 'book-outline' },
  { nombre: 'itinerario', etiqueta: cadenas.pestanas.itinerario, icono: 'map-outline' },
  { nombre: 'perfil', etiqueta: cadenas.pestanas.perfil, icono: 'person-outline' },
] as const;

/** Pestañas que viven dentro de la píldora; la última (Perfil) va desacoplada. */
const PESTANAS_EN_PASTILLA = 3;

/** Rol de accesibilidad de cada pestaña (sin literales en JSX, F0101-11). */
const ROL_PESTANA = 'tab' as const;

/** `pointerEvents` del contenedor flotante: el hueco deja pasar toques. */
const PUNTEROS = {
  cajaNinguno: 'box-none',
} as const;

function datosPestana(nombre: string) {
  return PESTANAS.find((pestana) => pestana.nombre === nombre) ?? null;
}

type PropsBotonPestana = {
  etiqueta: string;
  icono: (typeof PESTANAS)[number]['icono'];
  seleccionado: boolean;
  onPress: () => void;
};

/** Pestaña accesible: rol `tab` + estado `selected`, nunca solo color. */
function BotonPestana({ etiqueta, icono, seleccionado, onPress }: PropsBotonPestana) {
  const color = seleccionado ? colores.azulProfundo : colores.textoSecundario;

  return (
    <Pressable
      accessibilityLabel={etiqueta}
      accessibilityRole={ROL_PESTANA}
      accessibilityState={{ selected: seleccionado }}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.pestana,
        seleccionado ? estilos.pestanaActiva : null,
        pressed ? estilos.presionado : null,
      ]}
    >
      <Icono color={color} name={icono} size={20} />
      <Text
        allowFontScaling
        style={[estilos.etiqueta, seleccionado ? estilos.etiquetaActiva : null]}
      >
        {etiqueta}
      </Text>
    </Pressable>
  );
}

/**
 * Subconjunto estructural de las props que expo-router entrega al `tabBar`
 * personalizado (además recibe `descriptors` y `emitter`, que no se usan).
 */
type PropsBarraFlotante = {
  state: { index: number; routes: readonly { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
  insets: { bottom: number };
};

/**
 * Barra flotante tipo píldora (docs/DESIGN.md §6.10, patrón Stitch): las tres
 * primeras pestañas en la cápsula blanca y Perfil como botón circular
 * desacoplado. El orden y las etiquetas salen de `PESTANAS`; cada elemento
 * conserva rol `tab` y estado `selected` para TalkBack/VoiceOver.
 */
function BarraFlotante({ state, navigateToTab, insets }: PropsBarraFlotante) {
  const enPastilla = state.routes.slice(0, PESTANAS_EN_PASTILLA);
  const rutaPerfil = state.routes[PESTANAS_EN_PASTILLA];
  const datosPerfil = rutaPerfil === undefined ? null : datosPestana(rutaPerfil.name);

  return (
    <View
      pointerEvents={PUNTEROS.cajaNinguno}
      style={[estilos.contenedor, { bottom: espacio.md + insets.bottom }]}
    >
      <View style={estilos.pastilla}>
        {enPastilla.map((ruta, indice) => {
          const datos = datosPestana(ruta.name);
          if (datos === null) {
            return null;
          }
          return (
            <BotonPestana
              etiqueta={datos.etiqueta}
              icono={datos.icono}
              key={ruta.name}
              onPress={() => navigateToTab(ruta.key)}
              seleccionado={indice === state.index}
            />
          );
        })}
      </View>
      {rutaPerfil !== undefined && datosPerfil !== null ? (
        <Pressable
          accessibilityLabel={datosPerfil.etiqueta}
          accessibilityRole={ROL_PESTANA}
          accessibilityState={{ selected: state.index === PESTANAS_EN_PASTILLA }}
          onPress={() => navigateToTab(rutaPerfil.key)}
          style={({ pressed }) => [estilos.perfil, pressed ? estilos.presionado : null]}
        >
          <Icono
            color={
              state.index === PESTANAS_EN_PASTILLA
                ? colores.azulProfundo
                : colores.textoSecundario
            }
            name={datosPerfil.icono}
            size={24}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

export default function LayoutPestanas() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      // Barra personalizada (DESIGN.md §6.10): las pruebas solo afirman `PESTANAS`.
      tabBar={(props) => <BarraFlotante {...props} />}
    >
      {PESTANAS.map((pestana) => (
        <Tabs.Screen
          key={pestana.nombre}
          name={pestana.nombre}
          options={{
            title: pestana.etiqueta,
            tabBarAccessibilityLabel: pestana.etiqueta,
          }}
        />
      ))}
    </Tabs>
  );
}

const estilos = StyleSheet.create({
  /** Contenedor absoluto: `box-none` deja pasar los toques del hueco (mapa). */
  contenedor: {
    position: 'absolute',
    left: espacio.md,
    right: espacio.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
  },
  /** Cápsula blanca flotante con sombra suave teñida de azul. */
  pastilla: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colores.superficie,
    borderRadius: radio.chip,
    padding: espacio.xs,
    ...elevacion.flotante,
  },
  pestana: {
    flex: 1,
    minHeight: tactil.minimo,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.xs,
    borderRadius: radio.chip,
  },
  /** Sub-píldora del estado activo (patrón Stitch, §6.10). */
  pestanaActiva: {
    backgroundColor: colores.superficieSuave,
  },
  perfil: {
    width: 52,
    height: 52,
    borderRadius: radio.chip,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevacion.flotante,
  },
  presionado: {
    opacity: 0.85,
  },
  etiqueta: {
    ...tipografia.pie,
    fontWeight: '600',
    color: colores.textoSecundario,
  },
  etiquetaActiva: {
    fontWeight: '700',
    color: colores.azulProfundo,
  },
});
