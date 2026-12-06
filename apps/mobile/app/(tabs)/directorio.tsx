import { useCallback } from 'react';
import { FlatList, Platform, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { FiltrosPoi } from '@/features/catalogo/components/FiltrosPoi';
import { PoiFila } from '@/features/catalogo/components/PoiFila';
import { formatearFechaSincronizacion } from '@/features/catalogo/formato';
import {
  PLATAFORMA_ANDROID,
  RENDIMIENTO_LISTA,
  TECLADO_LISTA,
  TIPO_BANNER,
  TESTID,
  VARIANTE,
  type PoiVista,
} from '@/features/catalogo/types';
import { Buscador } from '@/features/inicio/components/Buscador';
import { useInicio } from '@/features/inicio/hooks/useInicio';
import { Banner, Boton, Cargando, EstadoVacio, Pantalla } from '@/shared/ui';

/**
 * Directorio (UI-01): lista completa del catálogo local con buscador, filtros y
 * acceso al mapa. Es la lista que antes vivía en Inicio.
 */
export default function PantallaDirectorio() {
  const router = useRouter();
  const {
    pois,
    todos,
    cargando,
    sincronizando,
    error,
    ultimaSincronizacion,
    recargar,
    filtros,
    cambiarFiltros,
    alternarCategoria,
    limpiarFiltros,
    categorias,
    municipios,
    conectado,
    hayFiltrosActivos,
  } = useInicio();

  const abrirPoi = useCallback(
    (id: string) => {
      router.push(`/poi/${id}`);
    },
    [router],
  );

  const textoConteo = `${pois.length} ${t('directorio.opciones')}`;
  const fechaSync = formatearFechaSincronizacion(ultimaSincronizacion);
  const mensajeOffline =
    fechaSync === null ? t('inicio.sinSincronizar') : `${t('inicio.datosDel')} ${fechaSync}`;

  const renderPoi = useCallback(
    ({ item }: { item: PoiVista }) => <PoiFila onPress={abrirPoi} poi={item} />,
    [abrirPoi],
  );

  return (
    <Pantalla titulo={t('pestanas.directorio')} testID={TESTID.inicioLista}>
      <View style={estilos.cabecera}>
        <Text allowFontScaling style={estilos.subtitulo}>
          {t('directorio.subtitulo')}
        </Text>
        <Text allowFontScaling style={estilos.conteo}>
          {textoConteo}
        </Text>
        <Boton
          etiqueta={t('directorio.verMapa')}
          onPress={() => router.push('/mapa')}
          variante={VARIANTE.secundario}
        />
      </View>

      <FiltrosPoi
        categorias={categorias}
        filtros={filtros}
        municipios={municipios}
        onAlternarCategoria={alternarCategoria}
        onCambiar={cambiarFiltros}
        onLimpiar={limpiarFiltros}
      />

      <Buscador
        onCambiar={(texto) => cambiarFiltros({ q: texto })}
        onLimpiar={() => cambiarFiltros({ q: '' })}
        valor={filtros.q}
      />

      {conectado === false ? (
        <Banner
          mensaje={mensajeOffline}
          testID={TESTID.inicioBannerOffline}
          tipo={TIPO_BANNER.aviso}
          titulo={t('comun.sinConexion')}
        />
      ) : null}

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      {cargando && todos.length === 0 ? (
        <Cargando mensaje={t('inicio.cargando')} />
      ) : (
        <FlatList
          contentContainerStyle={estilos.listaContenido}
          data={pois}
          initialNumToRender={RENDIMIENTO_LISTA.iniciales}
          keyboardShouldPersistTaps={TECLADO_LISTA.persistente}
          keyExtractor={(poi) => poi.id}
          maxToRenderPerBatch={RENDIMIENTO_LISTA.lote}
          removeClippedSubviews={Platform.OS === PLATAFORMA_ANDROID}
          testID={TESTID.inicioFlatList}
          updateCellsBatchingPeriod={RENDIMIENTO_LISTA.actualizacionMs}
          windowSize={RENDIMIENTO_LISTA.ventana}
          ListEmptyComponent={
            <View style={estilos.vacio}>
              <EstadoVacio
                mensaje={
                  hayFiltrosActivos
                    ? t('inicio.sinResultadosDetalle')
                    : t('inicio.vacioDetalle')
                }
                testID={TESTID.inicioVacio}
                titulo={
                  hayFiltrosActivos
                    ? t('inicio.sinResultadosTitulo')
                    : t('inicio.vacioTitulo')
                }
              />
              {hayFiltrosActivos ? (
                <Boton
                  etiqueta={t('inicio.limpiarFiltros')}
                  onPress={limpiarFiltros}
                  testID={TESTID.inicioLimpiarFiltros}
                  variante={VARIANTE.secundario}
                />
              ) : null}
            </View>
          }
          refreshControl={
            <RefreshControl
              colors={[colores.verdeAventuraTexto]}
              onRefresh={() => void recargar()}
              refreshing={sincronizando}
              tintColor={colores.verdeAventuraTexto}
            />
          }
          renderItem={renderPoi}
          style={estilos.lista}
        />
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    gap: espacio.xs,
  },
  subtitulo: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  conteo: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.textoSecundario,
  },
  lista: {
    flex: 1,
  },
  listaContenido: {
    gap: espacio.sm,
    // Espacio para la barra de navegación flotante (DESIGN.md §6.10).
    paddingBottom: espacio.xl * 3,
  },
  vacio: {
    gap: espacio.md,
    paddingVertical: espacio.lg,
  },
});
