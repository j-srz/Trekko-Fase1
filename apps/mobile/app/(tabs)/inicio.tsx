import { useCallback } from 'react';
import { FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio } from '@/core/theme/tokens';
import { FiltrosPoi } from '@/features/catalogo/components/FiltrosPoi';
import { PoiTarjeta } from '@/features/catalogo/components/PoiTarjeta';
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
import { RutasDestacadas } from '@/features/inicio/components/RutasDestacadas';
import { useInicio } from '@/features/inicio/hooks/useInicio';
import { Banner, Boton, Cargando, EstadoVacio, Pantalla } from '@/shared/ui';

/** Inicio: buscador, filtros, destacados y directorio offline-first. */
export default function PantallaInicio() {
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

  const fechaSync = formatearFechaSincronizacion(ultimaSincronizacion);
  const mensajeOffline =
    fechaSync === null ? t('inicio.sinSincronizar') : `${t('inicio.datosDel')} ${fechaSync}`;

  const renderPoi = useCallback(
    ({ item }: { item: PoiVista }) => <PoiTarjeta onPress={abrirPoi} poi={item} />,
    [abrirPoi],
  );

  return (
    <Pantalla titulo={t('pestanas.inicio')} testID={TESTID.inicioLista}>
      <Buscador
        onCambiar={(texto) => cambiarFiltros({ q: texto })}
        onLimpiar={() => cambiarFiltros({ q: '' })}
        valor={filtros.q}
      />

      <RutasDestacadas />

      <FiltrosPoi
        categorias={categorias}
        filtros={filtros}
        municipios={municipios}
        onAlternarCategoria={alternarCategoria}
        onCambiar={cambiarFiltros}
        onLimpiar={limpiarFiltros}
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
