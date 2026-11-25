import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Anuncia un mensaje al lector de pantalla (FRONT-07, tarea 1).
 *
 * Android ya anuncia los cambios mediante `accessibilityLiveRegion` en los
 * componentes; volver a llamar a `announceForAccessibility` duplicaría la
 * locución. iOS no implementa `accessibilityLiveRegion`, así que este es el
 * único camino para que un error aparezca al usuario de VoiceOver.
 */
export function anunciarMensaje(
  mensaje: string,
  plataforma: string = Platform.OS,
): void {
  if (plataforma !== 'ios') {
    return;
  }

  if (typeof AccessibilityInfo.announceForAccessibility !== 'function') {
    return;
  }

  const texto = mensaje.trim();
  if (texto.length === 0) {
    return;
  }

  AccessibilityInfo.announceForAccessibility(texto);
}
