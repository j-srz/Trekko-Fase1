/**
 * Conectividad de red (FRONT-02 tarea 6).
 *
 * `useConectividad()` expone el estado de la red para la UI; `alRecuperarSenial`
 * es el disparador "recuperó señal" que el motor de sync usa para reintentar.
 */
import { useEffect, useState } from 'react';

import NetInfo from '@react-native-community/netinfo';

export interface EstadoConectividad {
  /** null mientras NetInfo no ha emitido el primer estado. */
  conectado: boolean | null;
  tipo: string | null;
  esWifi: boolean | null;
}

const estadoInicial: EstadoConectividad = {
  conectado: null,
  tipo: null,
  esWifi: null,
};

export function useConectividad(): EstadoConectividad {
  const [estado, setEstado] = useState<EstadoConectividad>(estadoInicial);

  useEffect(() => {
    const desuscribir = NetInfo.addEventListener((estadoRed) => {
      setEstado({
        conectado: estadoRed.isConnected ?? null,
        tipo: estadoRed.type,
        esWifi: estadoRed.type === 'wifi',
      });
    });
    return () => desuscribir();
  }, []);

  return estado;
}

/**
 * Invoca `alRecuperar` cada vez que la red pasa de "sin conexión" a "conexión".
 * Devuelve la función para desuscribirse.
 */
export function alRecuperarSenial(alRecuperar: () => void): () => void {
  let estabaConectado: boolean | null = null;
  const desuscribir = NetInfo.addEventListener((estadoRed) => {
    const conectado = estadoRed.isConnected ?? false;
    if (estabaConectado === false && conectado) {
      alRecuperar();
    }
    estabaConectado = conectado;
  });
  return desuscribir;
}
