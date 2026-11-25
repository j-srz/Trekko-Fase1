import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Boton } from '@/shared/ui';

import { formatearDuracion, formatearMxn, textoMetaRuta, textoUsos } from '@/features/itinerarios/formato';
import { useRutasDestacadas } from '@/features/itinerarios/hooks/useRutas';
import {
  ICONOS,
  ROLES,
  TESTID,
  testIdRuta,
  VARIANTE,
} from '@/features/itinerarios/types';

/**
 * Sección "Trekko Originals" de Inicio (FRONT-06 tarea 6). Las rutas vienen
 * del pull de E-15 a la caché local; los botones llevan a Mis itinerarios y al
 * formulario de generación.
 */
export function RutasDestacadas() {
  const router = useRouter();
  const { rutas } = useRutasDestacadas();

  return (
    <View style={estilos.contenedor} testID={TESTID.rutas}>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {t('itinerarios.originalsTitulo')}
      </Text>
      <Text allowFontScaling style={estilos.detalle}>
        {t('itinerarios.originalsDetalle')}
      </Text>

      {rutas.length === 0 ? (
        <Text allowFontScaling style={estilos.detalle}>
          {t('itinerarios.sinRutas')}
        </Text>
      ) : (
        <ScrollView
          contentContainerStyle={estilos.lista}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {rutas.map((ruta) => {
            const etiqueta = `${ruta.titulo}, ${formatearMxn(
              ruta.costoEstimado,
            )}, ${formatearDuracion(ruta.duracionMin)}`;
            return (
              <Pressable
                accessibilityHint={t('itinerarios.verRuta')}
                accessibilityLabel={etiqueta}
                accessibilityRole={ROLES.boton}
                key={ruta.id}
                onPress={() => router.push(`/ruta/${ruta.id}`)}
                style={({ pressed }) => [estilos.tarjeta, pressed ? estilos.presionado : null]}
                testID={testIdRuta(ruta.id)}
              >
                <View style={estilos.filaTitulo}>
                  <Ionicons
                    name={ICONOS.ruta}
                    size={18}
                    color={colores.verdeAventuraTexto}
                  />
                  <Text allowFontScaling style={estilos.nombreRuta}>
                    {ruta.titulo}
                  </Text>
                </View>
                <Text allowFontScaling style={estilos.meta}>
                  {textoMetaRuta(ruta.costoEstimado, ruta.duracionMin)}
                </Text>
                <Text allowFontScaling style={estilos.meta}>
                  {textoUsos(ruta.usos)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={estilos.acciones}>
        <Boton
          etiqueta={t('itinerarios.misItinerarios')}
          onPress={() => router.push('/itinerario')}
          variante={VARIANTE.secundario}
        />
        <Boton
          etiqueta={t('itinerarios.crear')}
          onPress={() => router.push('/itinerario/nuevo')}
          testID={TESTID.crear}
          variante={VARIANTE.texto}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  lista: {
    gap: espacio.sm,
    paddingVertical: espacio.xs,
  },
  tarjeta: {
    width: 220,
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  presionado: {
    opacity: 0.85,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  nombreRuta: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  meta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  acciones: {
    gap: espacio.xs,
    paddingTop: espacio.xs,
  },
});
