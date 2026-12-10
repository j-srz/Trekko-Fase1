import { StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { FilaEnlace } from '@/features/prestador/components/FilaEnlace';
import { detalleActividad } from '@/features/prestador/components/etiquetas';
import { useActividades } from '@/features/prestador/hooks/useActividades';
import {
  ICONOS,
  RUTAS_PRESTADOR,
  TIPO_BANNER,
  VARIANTE,
  rutaActividad,
} from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Pantalla,
  Tarjeta,
} from '@/shared/ui';

/** Lista de actividades propias (E-50). */
export default function PantallaActividades() {
  const router = useRouter();
  const { actividades, cargando, error, sinPerfil, recargar } = useActividades();

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.actividad.titulo')} />

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.actividad.cargando')} /> : null}

      {!cargando && sinPerfil ? (
        <>
          <EstadoVacio
            mensaje={t('prestador.negocio.sinPrestador')}
            titulo={t('prestador.sinPerfilTitulo')}
          />
          <Boton
            etiqueta={t('prestador.negocio.irAlPanel')}
            onPress={() => router.replace(RUTAS_PRESTADOR.panel)}
            variante={VARIANTE.secundario}
          />
        </>
      ) : null}

      {!cargando && error === null && !sinPerfil ? (
        <>
          <Text allowFontScaling style={estilos.subtitulo}>
            {t('prestador.actividad.subtitulo')}
          </Text>
          {actividades.length === 0 ? (
            <EstadoVacio
              mensaje={t('prestador.actividad.sinActividades')}
              titulo={t('prestador.actividad.titulo')}
            />
          ) : (
            <Tarjeta>
              <View style={estilos.menu}>
                {actividades.map((actividad) => (
                  <FilaEnlace
                    detalle={detalleActividad(actividad.modo, actividad.estado)}
                    etiqueta={actividad.nombre}
                    icono={ICONOS.actividades}
                    key={actividad.id}
                    onPress={() => router.push(rutaActividad(actividad.id))}
                  />
                ))}
              </View>
            </Tarjeta>
          )}
          <Boton
            etiqueta={t('prestador.actividad.agregar')}
            onPress={() => router.push(RUTAS_PRESTADOR.actividadNueva)}
            variante={VARIANTE.secundario}
          />
        </>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subtitulo: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  menu: {
    gap: espacio.sm,
  },
});
