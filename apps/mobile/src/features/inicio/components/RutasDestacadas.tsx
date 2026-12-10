import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Banner, Cargando, Icono } from '@/shared/ui';
import {
  formatearDuracion,
  formatearMxn,
} from '@/features/itinerarios/formato';
import { useRutasDestacadas } from '@/features/itinerarios/hooks/useRutas';
import {
  ICONOS,
  ROLES,
  TESTID,
  testIdRuta,
  TIPO_BANNER,
} from '@/features/itinerarios/types';

const TITULO_RUTAS = 'Rutas recomendadas';

/**
 * Sección de rutas recomendadas de Inicio (FRONT-06 tarea 6). Las rutas vienen
 * del pull de E-15 a la caché local. Solo muestra rutas: la creación y la
 * gestión de itinerarios viven en la pestaña Itinerario (UI-01-25).
 *
 * FRONT-07 separa cargando / vacío / error: antes la sección decía "no hay
 * rutas" durante la primera lectura de la caché.
 */
export function RutasDestacadas() {
  const router = useRouter();
  const { conectado } = useConectividad();
  const { rutas, cargando, error, reintentar } = useRutasDestacadas();

  const sinConexion = conectado === false;

  return (
    <View style={estilos.contenedor} testID={TESTID.rutas}>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {TITULO_RUTAS}
      </Text>

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={reintentar}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : cargando ? (
        <Cargando mensaje={t('itinerarios.lista.cargando')} />
      ) : rutas.length === 0 ? (
        <Text allowFontScaling style={estilos.detalle}>
          {sinConexion ? t('itinerarios.sinRutas') : t('itinerarios.sinRutasGuardadas')}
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
                <View style={estilos.fotoRuta}>
                  <Icono color={colores.azulProfundo} name={ICONOS.ruta} size={30} />
                </View>
                <Text allowFontScaling numberOfLines={2} style={estilos.nombreRuta}>
                  {ruta.titulo}
                </Text>
                <View style={estilos.filaMeta}>
                  <Text allowFontScaling style={estilos.metaCosto}>
                    {formatearMxn(ruta.costoEstimado)}
                  </Text>
                  <Text allowFontScaling style={estilos.meta}>
                    {formatearDuracion(ruta.duracionMin)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Sin accesos a «Mis itinerarios» ni «Crear itinerario»: esa gestión
          queda solo en la pestaña Itinerario (UI-01-25). */}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  titulo: {
    ...tipografia.subtitulo,
    fontWeight: '700',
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
    width: 172,
    overflow: 'hidden',
    gap: espacio.sm,
    paddingBottom: espacio.sm,
    borderRadius: radio.boton,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  fotoRuta: {
    height: 86,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
  },
  presionado: {
    opacity: 0.85,
  },
  nombreRuta: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
    flexShrink: 1,
    paddingHorizontal: espacio.sm,
  },
  filaMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: espacio.xs,
  },
  metaCosto: {
    ...tipografia.pie,
    fontSize: 13,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
  meta: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
});
