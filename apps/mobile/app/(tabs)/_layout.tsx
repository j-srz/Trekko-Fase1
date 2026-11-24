import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, tipografia } from '@/core/theme/tokens';

export const unstable_settings = {
  initialRouteName: 'inicio',
};

/**
 * Pestañas en el orden obligatorio (FRONT-01 §6): Inicio, Grupos, Mapa, Perfil.
 * Se exporta para poder verificar el orden en las pruebas sin montar el router.
 */
export const PESTANAS = [
  { nombre: 'inicio', etiqueta: cadenas.pestanas.inicio, icono: 'home-outline' },
  { nombre: 'grupos', etiqueta: cadenas.pestanas.grupos, icono: 'people-outline' },
  { nombre: 'mapa', etiqueta: cadenas.pestanas.mapa, icono: 'map-outline' },
  { nombre: 'perfil', etiqueta: cadenas.pestanas.perfil, icono: 'person-outline' },
] as const;

/** El color que entrega el navegador puede no ser string; Ionicons exige string. */
function colorDeIcono(color: ColorValue, colorRespaldo: string): string {
  return typeof color === 'string' ? color : colorRespaldo;
}

export default function LayoutPestanas() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colores.verdeAventuraTexto,
        tabBarInactiveTintColor: colores.textoSecundario,
        tabBarStyle: {
          backgroundColor: colores.superficie,
          borderTopColor: colores.borde,
        },
        tabBarLabelStyle: {
          fontSize: tipografia.pie.fontSize,
          fontWeight: '600',
        },
      }}
    >
      {PESTANAS.map((pestana) => (
        <Tabs.Screen
          key={pestana.nombre}
          name={pestana.nombre}
          options={{
            title: pestana.etiqueta,
            tabBarAccessibilityLabel: pestana.etiqueta,
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name={pestana.icono}
                color={colorDeIcono(color, colores.textoSecundario)}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
