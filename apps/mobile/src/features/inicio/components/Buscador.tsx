import { t } from '@/core/i18n/es';
import { Campo } from '@/shared/ui';

import { ICONOS, TESTID } from '@/features/catalogo/types';

type Props = {
  valor: string;
  onCambiar: (texto: string) => void;
  onLimpiar: () => void;
};

/** Buscador local por nombre o descripción (FRONT-04 tarea 2). */
export function Buscador({ valor, onCambiar, onLimpiar }: Props) {
  return (
    <Campo
      accion={
        valor.length > 0
          ? {
              etiqueta: t('inicio.limpiarBusqueda'),
              onPress: onLimpiar,
              testID: TESTID.inicioLimpiarBusqueda,
            }
          : undefined
      }
      etiqueta={t('inicio.buscadorEtiqueta')}
      icono={ICONOS.buscador}
      marcador={t('inicio.buscadorMarcador')}
      onChangeText={onCambiar}
      testID={TESTID.inicioBuscador}
      valor={valor}
    />
  );
}
