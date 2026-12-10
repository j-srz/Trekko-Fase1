import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { SelectorFicha } from '@/features/prestador/components/SelectorFicha';
import { useFichasPropias } from '@/features/prestador/hooks/useFichasPropias';
import {
  RUTAS_PRESTADOR,
  TESTID,
  TIPO_BANNER,
  VARIANTE,
  rutaTarifas,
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

/** Selector de ficha para administrar tarifas (E-51). */
export default function PantallaTarifas() {
  const router = useRouter();
  const { fichas, cargando, error, sinPerfil, recargar } = useFichasPropias();

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.tarifas.titulo')} />

      {error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={error}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.tarifas.cargando')} /> : null}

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
            {t('prestador.tarifas.seleccionarDetalle')}
          </Text>
          {fichas.length === 0 ? (
            <EstadoVacio
              mensaje={t('prestador.tarifas.sinFichas')}
              titulo={t('prestador.tarifas.seleccionarTitulo')}
            />
          ) : (
            <SelectorFicha
              fichas={fichas}
              onElegir={(ficha) => router.push(rutaTarifas(ficha.id))}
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
