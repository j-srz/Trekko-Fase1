import { StyleSheet, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { Campo } from '@/shared/ui';

import { AUTOCOMPLETAR, TECLADO, TIPO_CONTENIDO, testIdCampo } from '../types';

type Props = {
  telefono: string;
  whatsapp: string;
  onTelefono: (valor: string) => void;
  onWhatsapp: (valor: string) => void;
  errorTelefono?: string;
  errorWhatsapp?: string;
  testIDPrefijo: string;
};

/** Campos de contacto compartidos por lugar, servicio y prestador. */
export function CampoContacto({
  telefono,
  whatsapp,
  onTelefono,
  onWhatsapp,
  errorTelefono,
  errorWhatsapp,
  testIDPrefijo,
}: Props) {
  return (
    <View style={estilos.contenedor}>
      <Campo
        autoCompletar={AUTOCOMPLETAR.telefono}
        ayuda={t('prestador.formulario.telefonoAyuda')}
        error={errorTelefono}
        etiqueta={t('prestador.formulario.telefono')}
        onChangeText={onTelefono}
        testID={testIdCampo(testIDPrefijo, 'telefono')}
        tipoContenido={TIPO_CONTENIDO.telefono}
        tipoTeclado={TECLADO.telefono}
        valor={telefono}
      />
      <Campo
        ayuda={t('prestador.formulario.telefonoAyuda')}
        error={errorWhatsapp}
        etiqueta={t('prestador.formulario.whatsapp')}
        onChangeText={onWhatsapp}
        testID={testIdCampo(testIDPrefijo, 'whatsapp')}
        tipoTeclado={TECLADO.telefono}
        valor={whatsapp}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
});
