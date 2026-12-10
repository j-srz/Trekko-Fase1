import { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { FiltrosPoi } from '@/features/catalogo/components/FiltrosPoi';
import { PoiFila } from '@/features/catalogo/components/PoiFila';
import { formatearFechaSincronizacion } from '@/features/catalogo/formato';
import {
  PLATAFORMA_ANDROID,
  PAGINACION_DIRECTORIO,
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
      const ficha = todos.find((item) => item.id === id);
      // Los servicios y actividades se abren en la ficha genérica; los
      // lugares conservan la pantalla de POI con horario y mapa.
      router.push(ficha && ficha.tipo !== 'lugar' ? `/ficha/${id}` : `/poi/${id}`);
    },
    [router, todos],
  );

  const firmaFiltros = JSON.stringify([
    filtros.q,
    filtros.categorias,
    filtros.costoMax,
    filtros.municipioId,
    filtros.tiempoMaxMin,
  ]);
  const textoConteo = `${pois.length} ${t('directorio.opciones')}`;
  const fechaSync = formatearFechaSincronizacion(ultimaSincronizacion);
  const mensajeOffline =
    fechaSync === null ? t('inicio.sinSincronizar') : `${t('inicio.datosDel')} ${fechaSync}`;

  return (
    <Pantalla titulo={t('pestanas.directorio')} testID={TESTID.inicioLista}>
      <View style={estilos.cabecera}>
        <Text allowFontScaling style={estilos.subtitulo}>
          {t('directorio.subtitulo')}
        </Text>
        <Text allowFontScaling style={estilos.conteo}>
          {textoConteo}
        </Text>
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
        <ListaDirectorio
          key={firmaFiltros}
          abrirPoi={abrirPoi}
          hayFiltrosActivos={hayFiltrosActivos}
          limpiarFiltros={limpiarFiltros}
          pois={pois}
          recargar={recargar}
          sincronizando={sincronizando}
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

type PropsListaDirectorio = {
  pois: PoiVista[];
  abrirPoi: (id: string) => void;
  sincronizando: boolean;
  recargar: () => Promise<void>;
  hayFiltrosActivos: boolean;
  limpiarFiltros: () => void;
};

function ListaDirectorio({
  pois,
  abrirPoi,
  sincronizando,
  recargar,
  hayFiltrosActivos,
  limpiarFiltros,
}: PropsListaDirectorio) {
  const [cantidadVisible, setCantidadVisible] = useState<number>(
    PAGINACION_DIRECTORIO.iniciales,
  );
  const poisVisibles = useMemo(
    () => pois.slice(0, cantidadVisible),
    [cantidadVisible, pois],
  );
  const cargarMas = useCallback(() => {
    if (cantidadVisible >= pois.length) {
      return;
    }
    setCantidadVisible(
      Math.min(cantidadVisible + PAGINACION_DIRECTORIO.lote, pois.length),
    );
  }, [cantidadVisible, pois.length]);
  const renderPoi = useCallback(
    ({ item }: { item: PoiVista }) => <PoiFila onPress={abrirPoi} poi={item} />,
    [abrirPoi],
  );

  return (
    <FlatList
      contentContainerStyle={estilos.listaContenido}
      data={poisVisibles}
      initialNumToRender={RENDIMIENTO_LISTA.iniciales}
      keyboardShouldPersistTaps={TECLADO_LISTA.persistente}
      keyExtractor={(poi) => poi.id}
      maxToRenderPerBatch={RENDIMIENTO_LISTA.lote}
      onEndReached={cargarMas}
      onEndReachedThreshold={PAGINACION_DIRECTORIO.umbral}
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
  );
}
