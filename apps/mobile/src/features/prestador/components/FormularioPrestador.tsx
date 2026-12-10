import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TipoPrestador } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { Banner, Boton, Campo } from '@/shared/ui';

import {
  AUTOCOMPLETAR,
  TECLADO,
  TIPO_BANNER,
  TIPOS_PRESTADOR,
  TIPO_CONTENIDO,
  TESTID,
  type DatosPrestadorForm,
} from '../types';
import { etiquetaTipoPrestador } from './etiquetas';
import { SelectorOpciones } from './SelectorOpciones';

type Props = {
  inicial?: DatosPrestadorForm;
  onGuardar: (datos: DatosPrestadorForm) => void;
  guardando: boolean;
  error: string | null;
  errores: Record<string, string>;
  etiquetaGuardar: string;
  etiquetaGuardando: string;
  testIDNombre: string;
  testIDGuardar: string;
};

export const DATOS_PRESTADOR_VACIOS: DatosPrestadorForm = {
  tipo: 'persona',
  nombre: '',
  descripcion: '',
  telefono: '',
  whatsapp: '',
  correoContacto: '',
  sitioWeb: '',
  instagram: '',
  idiomas: '',
};

const OPCIONES_TIPO = TIPOS_PRESTADOR.map((tipo) => ({
  valor: tipo,
  etiqueta: etiquetaTipoPrestador(tipo),
}));

/** Formulario compartido por el alta y la edición del perfil (E-47). */
export function FormularioPrestador({
  inicial,
  onGuardar,
  guardando,
  error,
  errores,
  etiquetaGuardar,
  etiquetaGuardando,
  testIDNombre,
  testIDGuardar,
}: Props) {
  const [datos, setDatos] = useState<DatosPrestadorForm>(
    inicial ?? DATOS_PRESTADOR_VACIOS,
  );

  const cambiar = (campo: keyof DatosPrestadorForm, valor: string) => {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  };

  const cambiarTipo = (tipo: TipoPrestador) => {
    setDatos((actual) => ({ ...actual, tipo }));
  };

  return (
    <View style={estilos.contenedor}>
      {error !== null ? (
        <Banner mensaje={error} tipo={TIPO_BANNER.error} titulo={t('comun.error')} />
      ) : null}
      <SelectorOpciones
        ayuda={t('prestador.formulario.nombreAyuda')}
        etiqueta={t('prestador.formulario.tipo')}
        onCambiar={cambiarTipo}
        opciones={OPCIONES_TIPO}
        testID={TESTID.tipoPrestador}
        valor={datos.tipo}
      />
      <Campo
        autoCompletar={AUTOCOMPLETAR.nombre}
        ayuda={t('prestador.formulario.nombreAyuda')}
        error={errores.nombre}
        etiqueta={t('prestador.formulario.nombre')}
        onChangeText={(valor) => cambiar('nombre', valor)}
        testID={testIDNombre}
        valor={datos.nombre}
      />
      <Campo
        ayuda={t('prestador.formulario.descripcionAyuda')}
        etiqueta={t('prestador.formulario.descripcion')}
        onChangeText={(valor) => cambiar('descripcion', valor)}
        testID={TESTID.prestadorDescripcion}
        valor={datos.descripcion}
      />
      <Campo
        autoCompletar={AUTOCOMPLETAR.telefono}
        ayuda={t('prestador.formulario.telefonoAyuda')}
        error={errores.telefono}
        etiqueta={t('prestador.formulario.telefono')}
        onChangeText={(valor) => cambiar('telefono', valor)}
        testID={TESTID.prestadorTelefono}
        tipoContenido={TIPO_CONTENIDO.telefono}
        tipoTeclado={TECLADO.telefono}
        valor={datos.telefono}
      />
      <Campo
        ayuda={t('prestador.formulario.telefonoAyuda')}
        error={errores.whatsapp}
        etiqueta={t('prestador.formulario.whatsapp')}
        onChangeText={(valor) => cambiar('whatsapp', valor)}
        testID={TESTID.prestadorWhatsapp}
        tipoTeclado={TECLADO.telefono}
        valor={datos.whatsapp}
      />
      <Campo
        autoCompletar={AUTOCOMPLETAR.correo}
        error={errores.correoContacto}
        etiqueta={t('prestador.formulario.correoContacto')}
        onChangeText={(valor) => cambiar('correoContacto', valor)}
        testID={TESTID.prestadorCorreo}
        tipoContenido={TIPO_CONTENIDO.correo}
        tipoTeclado={TECLADO.correo}
        valor={datos.correoContacto}
      />
      <Campo
        etiqueta={t('prestador.formulario.sitioWeb')}
        onChangeText={(valor) => cambiar('sitioWeb', valor)}
        testID={TESTID.prestadorSitio}
        valor={datos.sitioWeb}
      />
      <Campo
        etiqueta={t('prestador.formulario.instagram')}
        onChangeText={(valor) => cambiar('instagram', valor)}
        testID={TESTID.prestadorInstagram}
        valor={datos.instagram}
      />
      <Campo
        ayuda={t('prestador.formulario.idiomasAyuda')}
        etiqueta={t('prestador.formulario.idiomas')}
        onChangeText={(valor) => cambiar('idiomas', valor)}
        testID={TESTID.prestadorIdiomas}
        valor={datos.idiomas}
      />
      <Boton
        cargando={guardando}
        etiqueta={guardando ? etiquetaGuardando : etiquetaGuardar}
        onPress={() => onGuardar(datos)}
        testID={testIDGuardar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
});
