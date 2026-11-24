import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colores } from '@/core/theme/tokens';

/**
 * Layout raíz. Expo Router monta aquí el grupo de pestañas; las pantallas de
 * autenticación de FRONT-03 se colgarán del mismo Stack.
 */
export default function LayoutRaiz() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colores.blancoHueso },
        }}
      />
    </SafeAreaProvider>
  );
}
