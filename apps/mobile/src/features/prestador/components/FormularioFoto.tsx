import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton, Campo, Chip } from '@/shared/ui';

import type { DatosFotoForm } from '../services/fotos.service';
import { AUTOCOMPLETAR, TECLADO, TESTID, TIPO_BANNER, VARIANTE } from '../types';

export const FOTO_VACIA: DatosFotoForm = {
  url: '',
  alt: '',
  credito: '',
  orden: '',
  esPortada: false,
};

type Props = {
  onGuardar: (datos: DatosFotoForm) => void;
  guardando: boolean;
  error: string | null;
  errorUrl: string | null;
  etiquetaGuardar: string;
  etiquetaGuardando: string;
};

/** Alta de una foto por URL (E-54). No hay cámara ni subida de archivos. */
export function FormularioFoto({
  onGuardar,
  guardando,
  error,
  errorUrl,
  etiquetaGuardar,
  etiquetaGuardando,
}: Props) {
  const [datos, setDatos] = useState<DatosFotoForm>(FOTO_VACIA);

  function cambiar<K extends keyof DatosFotoForm>(
    campo: K,
    valor: DatosFotoForm[K],
  ) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  }

  return (
    <View style={estilos.contenedor}>
      {error !== null ? (
        <Banner mensaje={error} tipo={TIPO_BANNER.error} titulo={t('comun.error')} />
      ) : null}
      <Text allowFontScaling style={estilos.ayuda}>
        {t('prestador.fotos.porUrl')}
      </Text>
      <Campo
        autoCompletar={AUTOCOMPLETAR.url}
        error={errorUrl ?? undefined}
        etiqueta={t('prestador.fotos.url')}
        onChangeText={(valor) => cambiar('url', valor)}
        testID={TESTID.fotoUrl}
        tipoTeclado={TECLADO.url}
        valor={datos.url}
      />
      <Campo
        etiqueta={t('prestador.fotos.alt')}
        onChangeText={(valor) => cambiar('alt', valor)}
        testID={TESTID.fotoAlt}
        valor={datos.alt}
      />
      <Campo
        etiqueta={t('prestador.fotos.credito')}
        onChangeText={(valor) => cambiar('credito', valor)}
        testID={TESTID.fotoCredito}
        valor={datos.credito}
      />
      <Campo
        etiqueta={t('prestador.fotos.orden')}
        onChangeText={(valor) => cambiar('orden', valor)}
        testID={TESTID.fotoOrden}
        tipoTeclado={TECLADO.numero}
        valor={datos.orden}
      />
      <Chip
        etiqueta={t('prestador.fotos.portada')}
        onPress={() => cambiar('esPortada', !datos.esPortada)}
        seleccionado={datos.esPortada}
        testID={TESTID.fotoPortada}
      />
      <Boton
        cargando={guardando}
        etiqueta={guardando ? etiquetaGuardando : etiquetaGuardar}
        onPress={() => onGuardar(datos)}
        testID={TESTID.fotoGuardar}
        variante={VARIANTE.primario}
      />
      <Text allowFontScaling style={estilos.ayuda}>
        {t('prestador.fotos.sinBorrado')}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
});
