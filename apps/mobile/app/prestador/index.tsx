import { StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { FilaEnlace } from '@/features/prestador/components/FilaEnlace';
import { etiquetaTipoPrestador } from '@/features/prestador/components/etiquetas';
import { usePrestador } from '@/features/prestador/hooks/usePrestador';
import {
  ICONOS,
  ROLES,
  RUTAS_PRESTADOR,
  TESTID,
  TIPO_BANNER,
  TONO_INSIGNIA,
  VARIANTE,
} from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  Insignia,
  Pantalla,
  Tarjeta,
} from '@/shared/ui';

/** Panel del prestador (OLA-2-B5): estado del perfil y accesos. */
export default function PantallaPanelPrestador() {
  const router = useRouter();
  const { prestador, cargando, errorCarga, sinPerfil, recargar } = usePrestador();

  return (
    <Pantalla conScroll testID={TESTID.panel}>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.titulo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          testID={TESTID.panelError}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.cargando')} testID={TESTID.panelCargando} /> : null}

      {!cargando && sinPerfil ? (
        <Tarjeta testID={TESTID.panelSinPerfil}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {t('prestador.sinPerfilTitulo')}
          </Text>
          <Text allowFontScaling style={estilos.texto}>
            {t('prestador.sinPerfilDetalle')}
          </Text>
          <Boton
            etiqueta={t('prestador.registrarme')}
            onPress={() => router.push(RUTAS_PRESTADOR.registro)}
            testID={TESTID.panelRegistrarme}
          />
        </Tarjeta>
      ) : null}

      {!cargando && prestador !== null ? (
        <>
          <Tarjeta accessibilityLabel={prestador.nombre}>
            <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
              {prestador.nombre}
            </Text>
            <Text allowFontScaling style={estilos.texto}>
              {etiquetaTipoPrestador(prestador.tipo)}
            </Text>
            <View style={estilos.insignias}>
              {prestador.verificado ? (
                <Insignia
                  etiqueta={t('prestador.verificado')}
                  icono={ICONOS.verificado}
                  tono={TONO_INSIGNIA.verde}
                />
              ) : (
                <Insignia
                  etiqueta={t('prestador.pendienteVerificacion')}
                  icono={ICONOS.pendiente}
                  tono={TONO_INSIGNIA.aviso}
                />
              )}
              <Insignia
                etiqueta={
                  prestador.estado === 'activo'
                    ? t('prestador.estadoActivo')
                    : t('prestador.estadoSuspendido')
                }
                tono={prestador.estado === 'activo' ? 'neutro' : 'aviso'}
              />
            </View>
            <Text allowFontScaling style={estilos.ayuda}>
              {t('prestador.verificadoDetalle')}
            </Text>
            <Boton
              etiqueta={t('prestador.editarPerfil')}
              onPress={() => router.push(RUTAS_PRESTADOR.editar)}
              testID={TESTID.panelEditar}
              variante={VARIANTE.secundario}
            />
          </Tarjeta>

          <View style={estilos.menu}>
            <FilaEnlace
              detalle={t('prestador.miNegocioDetalle')}
              etiqueta={t('prestador.miNegocio')}
              icono={ICONOS.negocio}
              onPress={() => router.push(RUTAS_PRESTADOR.negocio)}
              testID={TESTID.panelNegocio}
            />
            <FilaEnlace
              detalle={t('prestador.serviciosDetalle')}
              etiqueta={t('prestador.servicios')}
              icono={ICONOS.servicios}
              onPress={() => router.push(RUTAS_PRESTADOR.servicios)}
              testID={TESTID.panelServicios}
            />
            <FilaEnlace
              detalle={t('prestador.actividadesDetalle')}
              etiqueta={t('prestador.actividades')}
              icono={ICONOS.actividades}
              onPress={() => router.push(RUTAS_PRESTADOR.actividades)}
              testID={TESTID.panelActividades}
            />
            <FilaEnlace
              detalle={t('prestador.tarifasDetalle')}
              etiqueta={t('prestador.accesoTarifas')}
              icono={ICONOS.tarifas}
              onPress={() => router.push(RUTAS_PRESTADOR.tarifas)}
              testID={TESTID.panelTarifas}
            />
            <FilaEnlace
              detalle={t('prestador.fotosDetalle')}
              etiqueta={t('prestador.accesoFotos')}
              icono={ICONOS.fotos}
              onPress={() => router.push(RUTAS_PRESTADOR.fotos)}
              testID={TESTID.panelFotos}
            />
            <FilaEnlace
              detalle={t('prestador.suscripcionDetalle')}
              etiqueta={t('prestador.accesoSuscripcion')}
              icono={ICONOS.suscripcion}
              onPress={() => router.push(RUTAS_PRESTADOR.suscripcion)}
              testID={TESTID.panelSuscripcion}
            />
          </View>
        </>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  texto: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
  },
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  insignias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
  menu: {
    gap: espacio.sm,
  },
});
