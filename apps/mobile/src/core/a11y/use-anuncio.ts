import { useEffect, useRef } from 'react';

import { anunciarMensaje } from './anuncios';

/**
 * Anuncia un mensaje nuevo al lector de pantalla (FRONT-07, tarea 1).
 *
 * Solo se anuncia cuando el texto cambia, para no repetir la locución en cada
 * render. Al limpiarse el mensaje se reinicia el estado para que el mismo error
 * vuelva a anunciarse si reaparece.
 */
export function useAnuncioAccesible(mensaje: string | null | undefined): void {
  const anterior = useRef<string | null>(null);

  useEffect(() => {
    if (mensaje === null || mensaje === undefined) {
      anterior.current = null;
      return;
    }

    const texto = mensaje.trim();
    if (texto.length === 0 || texto === anterior.current) {
      return;
    }

    anterior.current = texto;
    anunciarMensaje(texto);
  }, [mensaje]);
}
