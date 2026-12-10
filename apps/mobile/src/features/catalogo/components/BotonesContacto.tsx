import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ContactoPoi, EnlacesPoi, OrigenContactoPoi } from '@trekko/contracts';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Boton } from '@/shared/ui';

import { abrirEnlace, enlacesDeContacto } from '../services/enlaces';
import { REGION_VIVA, TESTID, VARIANTE } from '../types';

type Props = {
  enlaces?: EnlacesPoi | null;
  contacto?: ContactoPoi | null;
  origen?: OrigenContactoPoi | null;
};

/**
 * Botones de contacto directo (FRONT-04 tarea 5). Se ocultan si falta el dato y
 * avisan con texto si el dispositivo no puede abrir el enlace (nunca solo color).
 */
export function BotonesContacto({ enlaces, contacto, origen }: Props) {
  const [error, setError] = useState<string | null>(null);
  const finales = enlacesDeContacto(enlaces, contacto);

  useAnuncioAccesible(error);

  const abrir = async (url: string) => {
    const abierto = await abrirEnlace(url);
    setError(abierto ? null : t('catalogo.errorAlAbrirEnlace'));
  };

  if (finales.whatsapp === undefined && finales.llamada === undefined) {
    return null;
  }

  return (
    <View style={estilos.contenedor}>
      {origen !== null && origen !== undefined ? (
        <Text allowFontScaling style={estilos.origen}>
          {origen === 'negocio'
            ? t('catalogo.contacto.origenNegocio')
            : t('catalogo.contacto.origenLugar')}
        </Text>
      ) : null}
      <View style={estilos.fila}>
        {finales.whatsapp !== undefined ? (
          <Boton
            etiqueta={t('catalogo.contacto.whatsapp')}
            onPress={() => void abrir(finales.whatsapp ?? '')}
            testID={TESTID.botonWhatsapp}
            variante={VARIANTE.primario}
          />
        ) : null}
        {finales.llamada !== undefined ? (
          <Boton
            etiqueta={t('catalogo.contacto.llamar')}
            onPress={() => void abrir(finales.llamada ?? '')}
            testID={TESTID.botonLlamar}
            variante={VARIANTE.secundario}
          />
        ) : null}
      </View>
      {error !== null ? (
        <Text
          accessibilityLiveRegion={REGION_VIVA.asertiva}
          allowFontScaling
          style={estilos.error}
          testID={TESTID.contactoError}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.sm,
  },
  origen: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
