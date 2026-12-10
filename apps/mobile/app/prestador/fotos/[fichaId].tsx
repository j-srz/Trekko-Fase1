import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { FormularioFoto } from '@/features/prestador/components/FormularioFoto';
import { useFotos } from '@/features/prestador/hooks/useFotos';
import type { DatosFotoForm } from '@/features/prestador/services/fotos.service';
import {
  REDIMENSION,
  ROLES,
  TESTID,
  TIPO_BANNER,
  TONO_INSIGNIA,
} from '@/features/prestador/types';
import {
  Banner,
  Cabecera,
  Cargando,
  EstadoVacio,
  Insignia,
  Pantalla,
  Tarjeta,
} from '@/shared/ui';

/** Fotos de una ficha por URL (E-54). */
export default function PantallaFotosFicha() {
  const router = useRouter();
  const parametros = useLocalSearchParams<{ fichaId?: string | string[] }>();
  const fichaId = Array.isArray(parametros.fichaId)
    ? (parametros.fichaId[0] ?? '')
    : (parametros.fichaId ?? '');
  const {
    ficha,
    cargando,
    errorCarga,
    noEncontrada,
    guardando,
    errorGuardar,
    errorUrl,
    agregar,
    recargar,
  } = useFotos({ fichaId });
  const [version, setVersion] = useState(0);

  const claveFormularioFoto = `foto-${version}`;

  const agregarFoto = async (datos: DatosFotoForm) => {
    const creada = await agregar(datos);
    if (creada) {
      setVersion((actual) => actual + 1);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.fotos.titulo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.fotos.cargando')} /> : null}

      {!cargando && noEncontrada ? (
        <EstadoVacio
          mensaje={t('prestador.errores.noEncontrado')}
          titulo={t('prestador.fotos.titulo')}
        />
      ) : null}

      {!cargando && ficha !== null ? (
        <>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {ficha.nombre}
          </Text>
          <Text allowFontScaling style={estilos.subtitulo}>
            {t('prestador.fotos.subtitulo')}
          </Text>

          <View style={estilos.lista} testID={TESTID.fotosLista}>
            {ficha.media.length === 0 ? (
              <Text allowFontScaling style={estilos.ayuda}>
                {t('prestador.fotos.sinFotos')}
              </Text>
            ) : (
              ficha.media.map((foto) => (
                <Tarjeta key={foto.id}>
                  <Image
                    accessibilityLabel={foto.alt ?? ficha.nombre}
                    resizeMode={REDIMENSION.cover}
                    source={{ uri: foto.url }}
                    style={estilos.imagen}
                  />
                  <View style={estilos.filaTitulo}>
                    <Text allowFontScaling style={estilos.detalle}>
                      {foto.alt ?? foto.url}
                    </Text>
                    {foto.esPortada ? (
                      <Insignia
                        etiqueta={t('prestador.fotos.portadaBadge')}
                        tono={TONO_INSIGNIA.verde}
                      />
                    ) : null}
                  </View>
                  {foto.credito !== null ? (
                    <Text allowFontScaling style={estilos.ayuda}>
                      {foto.credito}
                    </Text>
                  ) : null}
                </Tarjeta>
              ))
            )}
          </View>

          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {t('prestador.fotos.agregarTitulo')}
          </Text>
          <FormularioFoto
            error={errorGuardar}
            errorUrl={errorUrl}
            etiquetaGuardando={t('prestador.fotos.guardando')}
            etiquetaGuardar={t('prestador.fotos.guardar')}
            guardando={guardando}
            key={claveFormularioFoto}
            onGuardar={(datos) => void agregarFoto(datos)}
          />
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
  subtitulo: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  lista: {
    gap: espacio.sm,
  },
  imagen: {
    width: '100%',
    height: 180,
    borderRadius: radio.tarjeta,
    backgroundColor: colores.borde,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
});
