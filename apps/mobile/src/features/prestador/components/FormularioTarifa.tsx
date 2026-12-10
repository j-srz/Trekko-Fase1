import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Banner, Boton, Campo, Chip } from '@/shared/ui';

import type { DatosTarifaForm, ErroresTarifa } from '../services/tarifas.service';
import {
  TECLADO,
  TESTID,
  TIPO_BANNER,
  TIPOS_PERSONA,
  UNIDADES_PRECIO,
  VARIANTE,
} from '../types';
import { etiquetaTipoPersona, etiquetaUnidad } from './etiquetas';
import { SelectorOpciones } from './SelectorOpciones';

type Props = {
  inicial: DatosTarifaForm;
  onGuardar: (datos: DatosTarifaForm) => void;
  onCancelar?: () => void;
  guardando: boolean;
  error: string | null;
  errores: ErroresTarifa;
  editando: boolean;
  etiquetaGuardar: string;
  etiquetaGuardando: string;
};

/** Alta/edición de una tarifa. La tarifa base es única por ficha. */
export function FormularioTarifa({
  inicial,
  onGuardar,
  onCancelar,
  guardando,
  error,
  errores,
  editando,
  etiquetaGuardar,
  etiquetaGuardando,
}: Props) {
  const [datos, setDatos] = useState<DatosTarifaForm>(inicial);

  function cambiar<K extends keyof DatosTarifaForm>(
    campo: K,
    valor: DatosTarifaForm[K],
  ) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  }

  return (
    <View style={estilos.contenedor}>
      {error !== null ? (
        <Banner
          mensaje={error}
          testID={TESTID.tarifaError}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}
      <Campo
        ayuda={t('prestador.tarifas.nombreAyuda')}
        error={errores.nombre}
        etiqueta={t('prestador.tarifas.nombre')}
        onChangeText={(valor) => cambiar('nombre', valor)}
        testID={TESTID.tarifaNombre}
        valor={datos.nombre}
      />
      <SelectorOpciones
        etiqueta={t('prestador.tarifas.tipoPersona')}
        onCambiar={(valor) => cambiar('tipoPersona', valor)}
        opciones={TIPOS_PERSONA.map((valor) => ({
          valor,
          etiqueta: etiquetaTipoPersona(valor),
        }))}
        testID={TESTID.tarifaTipoPersona}
        valor={datos.tipoPersona}
      />
      <Campo
        error={errores.precio}
        etiqueta={t('prestador.tarifas.precio')}
        onChangeText={(valor) => cambiar('precio', valor)}
        testID={TESTID.tarifaPrecio}
        tipoTeclado={TECLADO.decimal}
        valor={datos.precio}
      />
      <SelectorOpciones
        etiqueta={t('prestador.tarifas.unidad')}
        onCambiar={(valor) => cambiar('unidad', valor)}
        opciones={UNIDADES_PRECIO.map((valor) => ({
          valor,
          etiqueta: etiquetaUnidad(valor),
        }))}
        testID={TESTID.tarifaUnidad}
        valor={datos.unidad}
      />
      <Campo
        etiqueta={t('prestador.tarifas.condiciones')}
        onChangeText={(valor) => cambiar('condiciones', valor)}
        testID={TESTID.tarifaCondiciones}
        valor={datos.condiciones}
      />
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            ayuda={t('prestador.tarifas.vigenciaAyuda')}
            error={errores.vigencia}
            etiqueta={t('prestador.tarifas.vigenciaInicio')}
            onChangeText={(valor) => cambiar('vigenciaInicio', valor)}
            testID={TESTID.tarifaVigenciaInicio}
            valor={datos.vigenciaInicio}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            error={errores.vigencia}
            etiqueta={t('prestador.tarifas.vigenciaFin')}
            onChangeText={(valor) => cambiar('vigenciaFin', valor)}
            testID={TESTID.tarifaVigenciaFin}
            valor={datos.vigenciaFin}
          />
        </View>
      </View>
      <Chip
        etiqueta={t('prestador.tarifas.esBase')}
        onPress={() => cambiar('esBase', !datos.esBase)}
        seleccionado={datos.esBase}
        testID={TESTID.tarifaBase}
      />
      <Text allowFontScaling style={estilos.ayuda}>
        {t('prestador.tarifas.esBaseAyuda')} {t('prestador.tarifas.baseUnica')}
      </Text>
      <Boton
        cargando={guardando}
        etiqueta={guardando ? etiquetaGuardando : etiquetaGuardar}
        onPress={() => onGuardar(datos)}
        testID={TESTID.tarifaGuardar}
      />
      {editando && onCancelar !== undefined ? (
        <Boton
          etiqueta={t('prestador.tarifas.cancelarEdicion')}
          onPress={onCancelar}
          variante={VARIANTE.secundario}
        />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  fila: {
    flexDirection: 'row',
    gap: espacio.md,
  },
  mitad: {
    flex: 1,
  },
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
});
