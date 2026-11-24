import { Redirect } from 'expo-router';

/** El arranque de la app siempre cae en la primera pestaña (Inicio). */
export default function Indice() {
  return <Redirect href="/inicio" />;
}
