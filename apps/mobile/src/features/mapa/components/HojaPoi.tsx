import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';
import { BotonesContacto } from '@/features/catalogo/components/BotonesContacto';
import { EstadoAbierto } from '@/features/catalogo/components/EstadoAbierto';
import { formatearCosto } from '@/features/catalogo/formato';
import { estadoDeHorario } from '@/features/catalogo/services/horario';
import { Boton, Icono } from '@/shared/ui';

import { textoDistancia } from '../formato';
import {
  ANIMACION_MODAL,
  ICONO_DESTACADO,
  ROLES,
  TESTID,
  VARIANTE,
  type PoiMapa,
} from '../types';

type Props = {
  poi: PoiMapa | null;
  /** Solo para pruebas: instante con el que se calcula el estado. */
  ahora?: Date;
  onCerrar: () => void;
  onVerFicha: (poi: PoiMapa) => void;
};

/**
 * Hoja inferior de la ficha rápida (tarea 5): nombre, abierto/cerrado, costo,
 * distancia (solo desde la ubicación real) y contacto directo.
 */
export function HojaPoi({ poi, ahora, onCerrar, onVerFicha }: Props) {
  if (poi === null) {
    return null;
  }

  const estado = estadoDeHorario(poi.horario, ahora ?? new Date());
  const distancia = textoDistancia(poi.distanciaM);

  return (
    <Modal
      animationType={ANIMACION_MODAL.deslizar}
      onRequestClose={onCerrar}
      statusBarTranslucent
      transparent
      visible
    >
      <View style={estilos.fondo}>
        <Pressable
          accessible={false}
          onPress={onCerrar}
          style={[StyleSheet.absoluteFill, estilos.velo]}
        />

        <View
          accessibilityViewIsModal
          style={estilos.hoja}
          testID={TESTID.hoja}
        >
          <View style={estilos.filaTitulo}>
            <Text
              accessibilityRole={ROLES.encabezado}
              allowFontScaling
              style={estilos.nombre}
            >
              {poi.nombre}
            </Text>
            <Boton
              etiqueta={t('mapa.hoja.cerrar')}
              onPress={onCerrar}
              testID={TESTID.hojaCerrar}
              variante={VARIANTE.texto}
            />
          </View>

          <View style={estilos.fila}>
            <Text allowFontScaling style={estilos.categoria}>
              {poi.categoria.nombre}
            </Text>
            {poi.destacado ? (
              <View style={estilos.destacado}>
                <Icono color={colores.terracotaTexto} name={ICONO_DESTACADO} size={12} />
                <Text allowFontScaling style={estilos.destacadoTexto}>
                  {t('catalogo.destacado')}
                </Text>
              </View>
            ) : null}
          </View>

          <EstadoAbierto estado={estado} />

          <View style={estilos.filaDatos}>
            <Text allowFontScaling style={estilos.dato}>
              {formatearCosto(poi.costoPromedio)}
            </Text>
            {distancia !== null ? (
              <Text allowFontScaling style={estilos.dato}>
                {distancia}
              </Text>
            ) : null}
          </View>

          <BotonesContacto contacto={poi.contacto} enlaces={poi.enlaces} />

          <Boton
            etiqueta={t('mapa.hoja.verFicha')}
            onPress={() => onVerFicha(poi)}
            testID={TESTID.hojaVerFicha}
            variante={VARIANTE.secundario}
          />
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fondo: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  velo: {
    backgroundColor: colores.azulProfundo,
    opacity: 0.45,
  },
  /** Hoja flotante con radio de héroe y sombra suave (DESIGN.md §7, Mapa). */
  hoja: {
    gap: espacio.sm,
    padding: espacio.lg,
    paddingBottom: espacio.xl,
    borderTopLeftRadius: radio.imagen,
    borderTopRightRadius: radio.imagen,
    backgroundColor: colores.superficie,
    ...elevacion.flotante,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  nombre: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
  categoria: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  destacado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.sm,
    paddingVertical: 1,
    borderRadius: radio.chip,
    backgroundColor: colores.avisoFondo,
  },
  destacadoTexto: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.terracotaTexto,
  },
  filaDatos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  dato: {
    ...tipografia.cuerpo,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
});
