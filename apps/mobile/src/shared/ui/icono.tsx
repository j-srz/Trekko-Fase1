import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type Props = {
  name: ComponentProps<typeof Ionicons>['name'];
  size: number;
  color: string;
  testID?: string;
};

/**
 * Icono decorativo de la app (FRONT-07, tarea 1).
 *
 * Todos los iconos acompañan a un texto o a un elemento accesible con etiqueta
 * propia, así que se ocultan al lector de pantalla para que VoiceOver/TalkBack
 * no anuncie nombres de glifos ("star", "checkmark", …) como elementos mudos.
 */
export function Icono({ name, size, color, testID }: Props) {
  return (
    <Ionicons
      accessibilityElementsHidden
      accessible={false}
      color={color}
      importantForAccessibility="no-hide-descendants"
      name={name}
      size={size}
      testID={testID}
    />
  );
}
