import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { PuntoGeo } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { useUbicacion } from '@/features/mapa/hooks/useUbicacion';
import { Boton } from '@/shared/ui';

import { ESTADO_UBICACION, VARIANTE } from '../types';

type Props = {
  onUbicacion: (punto: PuntoGeo) => void;
  testID?: string;
};

/**
 * Botón «Usar mi ubicación» en primer plano (mismo patrón que FRONT-05).
 * El permiso se pide solo al pulsar; no hay seguimiento ni segundo plano.
 */
export function BotonUbicacion({ onUbicacion, testID }: Props) {
  const { estado, posicion, solicitar } = useUbicacion();
  const alObtener = useRef(onUbicacion);
  const solicitado = useRef(false);

  useEffect(() => {
    alObtener.current = onUbicacion;
  }, [onUbicacion]);

  useEffect(() => {
    if (posicion !== null && solicitado.current) {
      solicitado.current = false;
      alObtener.current(posicion);
    }
  }, [posicion]);

  const alPulsar = async () => {
    solicitado.current = true;
    await solicitar();
  };

  const etiqueta =
    estado === ESTADO_UBICACION.solicitando
      ? t('mapa.ubicacion.solicitando')
      : t('prestador.lugar.usarUbicacion');

  const mensaje =
    estado === 'concedido'
      ? t('prestador.lugar.ubicacionObtenida')
      : estado === 'denegado'
        ? t('prestador.lugar.ubicacionDenegada')
        : estado === 'error'
          ? t('prestador.lugar.ubicacionError')
          : null;

  return (
    <View style={estilos.contenedor}>
      <Boton
        cargando={estado === ESTADO_UBICACION.solicitando}
        etiqueta={etiqueta}
        onPress={() => void alPulsar()}
        testID={testID}
        variante={VARIANTE.secundario}
      />
      {mensaje !== null ? (
        <Text
          allowFontScaling
          style={[estilos.mensaje, estado === 'error' ? estilos.error : null]}
        >
          {mensaje}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  mensaje: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  error: {
    color: colores.errorTexto,
  },
});
