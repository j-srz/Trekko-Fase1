import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { SelectorFicha } from '@/features/prestador/components/SelectorFicha';
import { useFichasPropias } from '@/features/prestador/hooks/useFichasPropias';
import {
  RUTAS_PRESTADOR,
  TESTID,
  TIPO_BANNER,
  VARIANTE,
  rutaFotos,
} from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Pantalla,
} from '@/shared/ui';
import { StyleSheet, Text } from 'react-native';
import { colores, tipografia } from '@/core/theme/tokens';

/** Selector de ficha para administrar fotos (E-54). */
export default function PantallaFotos() {
  const router = useRouter();
  const { fichas, cargando, error, sinPerfil, recargar } = useFichasPropias();

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.fotos.titulo')} />

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.fotos.cargando')} /> : null}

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
            {t('prestador.fotos.seleccionarDetalle')}
          </Text>
          {fichas.length === 0 ? (
            <EstadoVacio
              mensaje={t('prestador.fotos.sinFichas')}
              titulo={t('prestador.fotos.seleccionarTitulo')}
            />
          ) : (
            <SelectorFicha
              fichas={fichas}
              onElegir={(ficha) => router.push(rutaFotos(ficha.id))}
              testIDPrefijo={TESTID.seleccionFichas}
            />
          )}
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
});
