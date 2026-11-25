import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colores } from '@/core/theme/tokens';
import { useArranqueSesion, useSesion } from '@/features/auth/hooks/useSesion';
import { TESTID } from '@/features/auth/types';
import { Cargando } from '@/shared/ui';

/**
 * Contenido del layout raíz: restaura la sesión, aplica la guardia de rutas y
 * evita el destello de login mientras se hidrata (FRONT-03 tarea 5).
 */
function Contenido() {
  useArranqueSesion();
  const { hidratado } = useSesion();

  if (!hidratado) {
    return (
      <SafeAreaView style={estilos.carga}>
        <Cargando testID={TESTID.sesionCargando} />
      </SafeAreaView>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colores.blancoHueso },
      }}
    />
  );
}

/** Layout raíz: expone `(auth)`, `(tabs)` y el resto de rutas de la app. */
export default function LayoutRaiz() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Contenido />
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  carga: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: colores.blancoHueso,
  },
});
