import { StyleSheet, Text, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { FilaEnlace } from '@/features/prestador/components/FilaEnlace';
import { FormularioNegocio } from '@/features/prestador/components/FormularioNegocio';
import { etiquetaEstado } from '@/features/prestador/components/etiquetas';
import { TarjetaSuscripcion } from '@/features/prestador/components/TarjetaSuscripcion';
import { useNegocio } from '@/features/prestador/hooks/useNegocio';
import { useOpcionesCatalogo } from '@/features/prestador/hooks/useOpcionesCatalogo';
import {
  ICONOS,
  ROLES,
  RUTAS_PRESTADOR,
  TESTID,
  TIPO_BANNER,
  TONO_INSIGNIA,
  VARIANTE,
  rutaLugar,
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

/** Mi negocio: datos, lugares y suscripción (E-48). */
export default function PantallaNegocio() {
  const router = useRouter();
  const {
    negocio,
    negocios,
    lugares,
    cargando,
    errorCarga,
    sinPrestador,
    sinNegocio,
    recargar,
    guardando,
    errorGuardar,
    errores,
    guardar,
  } = useNegocio();
  const { categorias } = useOpcionesCatalogo();

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.negocio.titulo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.negocio.cargando')} /> : null}

      {!cargando && errorCarga === null && sinPrestador ? (
        <Tarjeta>
          <Text allowFontScaling style={estilos.texto}>
            {t('prestador.negocio.sinPrestador')}
          </Text>
          <Boton
            etiqueta={t('prestador.negocio.irAlPanel')}
            onPress={() => router.replace(RUTAS_PRESTADOR.panel)}
            variante={VARIANTE.secundario}
          />
        </Tarjeta>
      ) : null}

      {!cargando && errorCarga === null && !sinPrestador && sinNegocio ? (
        <View style={estilos.seccion}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {t('prestador.negocio.sinNegocioTitulo')}
          </Text>
          <Text allowFontScaling style={estilos.texto}>
            {t('prestador.negocio.sinNegocioDetalle')}
          </Text>
          <FormularioNegocio
            categorias={categorias}
            error={errorGuardar}
            errores={errores}
            esNuevo
            guardando={guardando}
            inicial={{
              nombre: '',
              categoriaSlug: '',
              telefono: '',
              whatsapp: '',
            }}
            onGuardar={(valores) => void guardar(valores)}
            testIDGuardar={TESTID.negocioGuardar}
            testIDNombre={TESTID.negocioNombre}
          />
        </View>
      ) : null}

      {!cargando && errorCarga === null && !sinPrestador && negocio !== null ? (
        <>
          <Tarjeta accessibilityLabel={negocio.nombre}>
            <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
              {negocio.nombre}
            </Text>
            <View style={estilos.insignias}>
              <Insignia
                etiqueta={
                  negocio.verificado
                    ? t('prestador.negocio.verificado')
                    : t('prestador.negocio.sinVerificar')
                }
                icono={negocio.verificado ? ICONOS.verificado : ICONOS.pendiente}
                tono={negocio.verificado ? 'verde' : 'aviso'}
              />
              <Insignia etiqueta={negocio.categoria.nombre} tono={TONO_INSIGNIA.neutro} />
            </View>
            {negocios.length > 1 ? (
              <Text allowFontScaling style={estilos.ayuda}>
                {t('prestador.negocio.variosAviso')}
              </Text>
            ) : null}
          </Tarjeta>

          <FormularioNegocio
            categoriaActual={negocio.categoria.nombre}
            categorias={categorias}
            error={errorGuardar}
            errores={errores}
            esNuevo={false}
            guardando={guardando}
            inicial={{
              nombre: negocio.nombre,
              categoriaSlug: negocio.categoria.slug,
              telefono: negocio.contacto.telefono ?? '',
              whatsapp: negocio.contacto.whatsapp ?? '',
            }}
            onGuardar={(valores) => void guardar(valores)}
            testIDGuardar={TESTID.negocioGuardar}
            testIDNombre={TESTID.negocioNombre}
          />

          <TarjetaSuscripcion
            suscripcion={negocio.suscripcion}
            testID={TESTID.negocioSuscripcion}
          />

          <View style={estilos.seccion}>
            <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
              {t('prestador.negocio.lugaresTitulo')}
            </Text>
            <Text allowFontScaling style={estilos.texto}>
              {t('prestador.negocio.lugaresDetalle')}
            </Text>
            {lugares.length === 0 ? (
              <Text allowFontScaling style={estilos.ayuda} testID={TESTID.negocioLugares}>
                {t('prestador.negocio.sinLugares')}
              </Text>
            ) : (
              <View style={estilos.menu} testID={TESTID.negocioLugares}>
                {lugares.map((lugar) => (
                  <FilaEnlace
                    detalle={etiquetaEstado(lugar.estado)}
                    etiqueta={lugar.nombre}
                    icono={ICONOS.negocio}
                    key={lugar.id}
                    onPress={() => router.push(rutaLugar(lugar.id))}
                  />
                ))}
              </View>
            )}
            <Boton
              etiqueta={t('prestador.negocio.agregarLugar')}
              onPress={() => router.push(RUTAS_PRESTADOR.lugarNuevo)}
              testID={TESTID.negocioAgregarLugar}
              variante={VARIANTE.secundario}
            />
          </View>
        </>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  seccion: {
    gap: espacio.md,
  },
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
