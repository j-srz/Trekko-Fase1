import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { useSesion } from '@/features/auth/hooks/useSesion';
import { TESTID, VARIANTE } from '@/features/auth/types';
import { Boton, EstadoVacio, Pantalla, Tarjeta } from '@/shared/ui';

/**
 * Perfil: placeholder de FRONT-08 con el cierre de sesión de FRONT-03 (tarea
 * 6). Al cerrar se revoca el refresh, se borran los tokens y los datos del
 * usuario en la base local; el catálogo se conserva.
 */
export default function PantallaPerfil() {
  const { usuario, cerrarSesion } = useSesion();
  const [saliendo, setSaliendo] = useState(false);
  const enCurso = useRef(false);

  const alCerrarSesion = useCallback(() => {
    if (enCurso.current) {
      return;
    }
    enCurso.current = true;
    setSaliendo(true);
    void cerrarSesion().finally(() => {
      enCurso.current = false;
      setSaliendo(false);
    });
  }, [cerrarSesion]);

  return (
    <Pantalla titulo={cadenas.pestanas.perfil}>
      <EstadoVacio mensaje={cadenas.perfil.mensaje} />
      <Tarjeta>
        <View style={estilos.sesion}>
          {usuario !== null ? (
            <Text allowFontScaling style={estilos.usuario}>
              {usuario.nombre}
            </Text>
          ) : null}
          <Text allowFontScaling style={estilos.detalle}>
            {cadenas.perfil.cerrarSesionDetalle}
          </Text>
          <Boton
            cargando={saliendo}
            deshabilitado={saliendo}
            etiqueta={cadenas.perfil.cerrarSesion}
            onPress={alCerrarSesion}
            testID={TESTID.perfilCerrarSesion}
            variante={VARIANTE.secundario}
          />
        </View>
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  sesion: {
    gap: espacio.sm,
  },
  usuario: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
});
