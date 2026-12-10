import { StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { FilaEnlace } from '@/features/prestador/components/FilaEnlace';
import { detalleServicio } from '@/features/prestador/components/etiquetas';
import { useServicios } from '@/features/prestador/hooks/useServicios';
import {
  ICONOS,
  RUTAS_PRESTADOR,
  TIPO_BANNER,
  VARIANTE,
  rutaServicio,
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

/** Lista de servicios propios, incluidos borradores (E-49). */
export default function PantallaServicios() {
  const router = useRouter();
  const { servicios, cargando, error, sinPerfil, recargar } = useServicios();

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.servicio.titulo')} />

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.servicio.cargando')} /> : null}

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
            {t('prestador.servicio.subtitulo')}
          </Text>
          {servicios.length === 0 ? (
            <EstadoVacio
              mensaje={t('prestador.servicio.sinServicios')}
              titulo={t('prestador.servicio.titulo')}
            />
          ) : (
            <Tarjeta>
              <View style={estilos.menu}>
                {servicios.map((servicio) => (
                  <FilaEnlace
                    detalle={detalleServicio(servicio.clase, servicio.estado)}
                    etiqueta={servicio.nombre}
                    icono={ICONOS.servicios}
                    key={servicio.id}
                    onPress={() => router.push(rutaServicio(servicio.id))}
                  />
                ))}
              </View>
            </Tarjeta>
          )}
          <Boton
            etiqueta={t('prestador.servicio.agregar')}
            onPress={() => router.push(RUTAS_PRESTADOR.servicioNuevo)}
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
