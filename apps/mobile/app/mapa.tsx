import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';
import { ControlesFiltro } from '@/features/mapa/components/ControlesFiltro';
import { HojaPoi } from '@/features/mapa/components/HojaPoi';
import { MapaPois } from '@/features/mapa/components/MapaPois';
import { usePoisCercanos } from '@/features/mapa/hooks/usePoisCercanos';
import { useUbicacion } from '@/features/mapa/hooks/useUbicacion';
import { TESTID, ESTADO_UBICACION, ROLES, TIPO_BANNER, VARIANTE } from '@/features/mapa/types';
import { Banner, Boton, Cabecera, Cargando, Pantalla, Tarjeta } from '@/shared/ui';

/**
 * Mapa (FRONT-05): pines desde la caché local, refresco E-08 con red,
 * ubicación solo en primer plano y hoja con contacto directo.
 */
export default function PantallaMapa() {
  const router = useRouter();
  const { estado, posicion, puedeReintentar, solicitar, abrirAjustes } = useUbicacion();
  const mapa = usePoisCercanos({ ubicacion: posicion });
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);

  const seleccionado =
    mapa.pois.find((poi) => poi.id === seleccionadoId) ?? null;

  const usarMiUbicacion = useCallback(() => {
    mapa.cambiarFiltros({ municipioId: null });
    void solicitar();
  }, [mapa, solicitar]);

  const centrarEnMiUbicacion = useCallback(() => {
    mapa.cambiarFiltros({ municipioId: null });
    if (posicion === null) {
      void solicitar();
    }
  }, [mapa, posicion, solicitar]);

  const verFicha = useCallback(
    (id: string) => {
      setSeleccionadoId(null);
      router.push(`/poi/${id}`);
    },
    [router],
  );

  const mostrarTarjetaUbicacion = estado !== 'concedido';
  const denegadaPermanente = estado === 'denegado' && !puedeReintentar;
  const tituloUbicacion =
    estado === 'denegado'
      ? t('mapa.ubicacion.denegadaTitulo')
      : estado === 'error'
        ? t('comun.error')
        : t('mapa.ubicacion.titulo');
  const detalleUbicacion =
    estado === 'denegado'
      ? denegadaPermanente
        ? t('mapa.ubicacion.denegadaPermanenteDetalle')
        : t('mapa.ubicacion.denegadaDetalle')
      : estado === 'error'
        ? t('mapa.ubicacion.error')
        : t('mapa.ubicacion.detalle');

  useAnuncioAccesible(
    estado === 'error' || estado === 'denegado' ? tituloUbicacion : null,
  );

  const textoCentro =
    mapa.origen === null
      ? null
      : `${t('mapa.centradoEn')} ${
          mapa.origen.tipo === 'municipio'
            ? mapa.origen.nombre
            : t('mapa.miUbicacion')
        }`;

  return (
    <Pantalla testID={TESTID.pantalla}>
      <Cabecera onVolver={() => router.back()} titulo={t('pestanas.mapa')} />
      {mapa.conectado === false ? (
        <Banner
          mensaje={t('mapa.bannerOfflineMensaje')}
          testID={TESTID.bannerOffline}
          tipo={TIPO_BANNER.aviso}
          titulo={t('mapa.bannerOfflineTitulo')}
        />
      ) : null}

      {mapa.error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={mapa.error}
          onReintentar={() => void mapa.actualizar()}
          testID={TESTID.error}
          tipo={TIPO_BANNER.error}
          titulo={t('mapa.errorTitulo')}
        />
      ) : null}

      {mostrarTarjetaUbicacion ? (
        <Tarjeta>
          <View style={estilos.tarjetaUbicacion} testID={TESTID.ubicacionTarjeta}>
            <Text
              accessibilityRole={ROLES.encabezado}
              allowFontScaling
              style={estilos.tituloUbicacion}
            >
              {tituloUbicacion}
            </Text>
            <Text allowFontScaling style={estilos.detalleUbicacion}>
              {detalleUbicacion}
            </Text>
            {denegadaPermanente ? (
              <Boton
                etiqueta={t('mapa.ubicacion.abrirAjustes')}
                onPress={() => void abrirAjustes()}
                testID={TESTID.ubicacionBoton}
              />
            ) : (
              <Boton
                cargando={estado === ESTADO_UBICACION.solicitando}
                etiqueta={t('mapa.ubicacion.boton')}
                onPress={usarMiUbicacion}
                testID={TESTID.ubicacionBoton}
              />
            )}
          </View>
        </Tarjeta>
      ) : null}

      <ControlesFiltro
        categorias={mapa.categorias}
        filtros={mapa.filtros}
        hayUbicacion={posicion !== null}
        municipios={mapa.municipios}
        onAlternarCategoria={mapa.alternarCategoria}
        onCambiarFiltros={mapa.cambiarFiltros}
        onLimpiar={mapa.limpiarFiltros}
        onSeleccionarMunicipio={mapa.seleccionarMunicipio}
      />

      {estado === ESTADO_UBICACION.concedido && mapa.filtros.municipioId !== null ? (
        <Boton
          etiqueta={t('mapa.ubicacion.centrar')}
          onPress={centrarEnMiUbicacion}
          testID={TESTID.centrarBoton}
          variante={VARIANTE.secundario}
        />
      ) : null}

      {textoCentro !== null ? (
        <Text allowFontScaling style={estilos.centro}>
          {textoCentro}
        </Text>
      ) : null}

      {mapa.cargando ? <Cargando mensaje={t('mapa.cargando')} /> : null}

      <View style={estilos.marcoMapa}>
        <MapaPois
          centro={mapa.origen}
          mostrarUbicacion={estado === ESTADO_UBICACION.concedido}
          onPressPoi={(poi) => setSeleccionadoId(poi.id)}
          pois={mapa.pois}
        />
      </View>

      {!mapa.cargando && mapa.origen !== null && mapa.pois.length === 0 ? (
        <Text allowFontScaling style={estilos.sinLugares} testID={TESTID.sinLugares}>
          {t('mapa.sinLugares')}
        </Text>
      ) : null}

      <HojaPoi
        onCerrar={() => setSeleccionadoId(null)}
        onVerFicha={(poi) => verFicha(poi.id)}
        poi={seleccionado}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tarjetaUbicacion: {
    gap: espacio.sm,
  },
  tituloUbicacion: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  detalleUbicacion: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  centro: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  marcoMapa: {
    flex: 1,
    minHeight: 200,
    borderRadius: radio.imagen,
    borderWidth: 1,
    borderColor: colores.borde,
    overflow: 'hidden',
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  sinLugares: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
});
