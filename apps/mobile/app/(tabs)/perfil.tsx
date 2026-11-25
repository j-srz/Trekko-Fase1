import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { useSesion } from '@/features/auth/hooks/useSesion';
import { ICONOS, TESTID, VARIANTE } from '@/features/auth/types';
import { Boton, EstadoVacio, Icono, Pantalla, Tarjeta } from '@/shared/ui';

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
      {/* Tarjeta de perfil con avatar (DESIGN.md §7, fila Perfil). */}
      <Tarjeta>
        <View style={estilos.perfil}>
          <View style={estilos.avatar}>
            <Icono color={colores.azulProfundo} name={ICONOS.persona} size={28} />
          </View>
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

      <EstadoVacio mensaje={cadenas.perfil.mensaje} />

      {/* Espacio para la barra de navegación flotante (DESIGN.md §6.10). */}
      <View style={estilos.espaciador} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  perfil: {
    gap: espacio.sm,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
  },
  usuario: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  espaciador: {
    height: espacio.xl * 2,
  },
});
