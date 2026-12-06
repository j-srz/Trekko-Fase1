import { useCallback, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { PoiTarjeta } from '@/features/catalogo/components/PoiTarjeta';
import { formatearFechaSincronizacion } from '@/features/catalogo/formato';
import {
  ROLES,
  TIPO_BANNER,
  TESTID,
  VARIANTE,
  type PoiVista,
} from '@/features/catalogo/types';
import { Buscador } from '@/features/inicio/components/Buscador';
import { RutasDestacadas } from '@/features/inicio/components/RutasDestacadas';
import { useInicio } from '@/features/inicio/hooks/useInicio';
import { Banner, Boton, Cargando, Chip, EstadoVacio, Pantalla } from '@/shared/ui';

/** Lugares por carrusel: el carrusel no es una lista larga (la lista completa está en Directorio). */
const LIMITE_CARRUSEL = 8;
const SLUG_HOSPEDAJE = 'hospedaje';

/**
 * Inicio (UI-01): buscador, chips de categoría, carrusel «Lugares para
 * descubrir», Trekko Originals y «Dónde hospedarte». Usa los mismos datos
 * locales que el Directorio; la lista completa está en esa pestaña.
 */
export default function PantallaInicio() {
  const router = useRouter();
  const {
    pois,
    todos,
    cargando,
    error,
    ultimaSincronizacion,
    recargar,
    filtros,
    cambiarFiltros,
    alternarCategoria,
    limpiarFiltros,
    categorias,
    conectado,
    hayFiltrosActivos,
  } = useInicio();

  const abrirPoi = useCallback(
    (id: string) => {
      router.push(`/poi/${id}`);
    },
    [router],
  );

  const lugares = useMemo(
    () =>
      [...pois]
        .sort((a, b) => Number(b.destacado) - Number(a.destacado))
        .slice(0, LIMITE_CARRUSEL),
    [pois],
  );

  const hospedajes = useMemo(
    () =>
      pois.filter((poi) => poi.categoria.slug === SLUG_HOSPEDAJE).slice(0, LIMITE_CARRUSEL),
    [pois],
  );

  const fechaSync = formatearFechaSincronizacion(ultimaSincronizacion);
  const mensajeOffline =
    fechaSync === null ? t('inicio.sinSincronizar') : `${t('inicio.datosDel')} ${fechaSync}`;

  const sinCategoria = filtros.categorias.length === 0;

  const carrusel = (lista: PoiVista[]) => (
    <ScrollView
      contentContainerStyle={estilos.carrusel}
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      {lista.map((poi) => (
        <View key={poi.id} style={estilos.carta}>
          <PoiTarjeta onPress={abrirPoi} poi={poi} />
        </View>
      ))}
    </ScrollView>
  );

  return (
    <Pantalla conScroll testID={TESTID.inicioLista}>
      <Buscador
        onCambiar={(texto) => cambiarFiltros({ q: texto })}
        onLimpiar={() => cambiarFiltros({ q: '' })}
        valor={filtros.q}
      />

      <ScrollView
        contentContainerStyle={estilos.chips}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <Chip
          etiqueta={t('catalogo.filtros.todos')}
          onPress={() => cambiarFiltros({ categorias: [] })}
          seleccionado={sinCategoria}
        />
        {categorias.map((categoria) => (
          <Chip
            etiqueta={categoria.nombre}
            key={categoria.slug}
            onPress={() => alternarCategoria(categoria.slug)}
            seleccionado={filtros.categorias.includes(categoria.slug)}
          />
        ))}
      </ScrollView>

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
      ) : lugares.length === 0 ? (
        <View style={estilos.vacio}>
          <EstadoVacio
            mensaje={
              hayFiltrosActivos ? t('inicio.sinResultadosDetalle') : t('inicio.vacioDetalle')
            }
            testID={TESTID.inicioVacio}
            titulo={
              hayFiltrosActivos ? t('inicio.sinResultadosTitulo') : t('inicio.vacioTitulo')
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
      ) : (
        <View style={estilos.seccion}>
          <View style={estilos.encabezadoSeccion}>
            <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
              {t('inicio.seccionLugares')}
            </Text>
            <Boton
              etiqueta={t('inicio.verTodos')}
              onPress={() => router.push('/directorio')}
              variante={VARIANTE.texto}
            />
          </View>
          {carrusel(lugares)}
        </View>
      )}

      <RutasDestacadas />

      {hospedajes.length > 0 ? (
        <View style={estilos.seccion}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {t('inicio.seccionHospedaje')}
          </Text>
          {carrusel(hospedajes)}
        </View>
      ) : null}

      <Boton
        etiqueta={t('directorio.verMapa')}
        onPress={() => router.push('/mapa')}
        variante={VARIANTE.secundario}
      />

      {/* Ocupa el hueco de la barra flotante (DESIGN.md §6.10). */}
      <View style={estilos.espaciador} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  chips: {
    gap: espacio.xs,
    paddingVertical: espacio.xs,
  },
  seccion: {
    gap: espacio.sm,
  },
  encabezadoSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  carrusel: {
    gap: espacio.sm,
    paddingVertical: espacio.xs,
  },
  carta: {
    width: 232,
  },
  vacio: {
    gap: espacio.md,
    paddingVertical: espacio.lg,
  },
  espaciador: {
    height: espacio.xl * 3,
  },
});
