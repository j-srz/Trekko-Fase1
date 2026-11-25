/**
 * Todas las cadenas visibles de la app (01 §4: i18n en `src/core/i18n/es.ts`).
 * Prohibido escribir texto literal en pantallas: usa `t('grupo.clave')`.
 */
export const cadenas = {
  app: {
    nombre: 'Trekko',
  },
  permisos: {
    ubicacion:
      'Trekko usa tu ubicación solo mientras usas la app, para mostrarte lugares y rutas cercanas.',
  },
  pestanas: {
    inicio: 'Inicio',
    grupos: 'Grupos',
    mapa: 'Mapa',
    perfil: 'Perfil',
  },
  inicio: {
    mensaje: 'Aquí verás lugares, negocios y rutas cerca de ti.',
  },
  grupos: {
    mensaje: 'Organiza viajes con otras personas y comparte el itinerario.',
  },
  mapa: {
    mensaje: 'Explora el mapa y descubre qué hay a tu alrededor.',
  },
  perfil: {
    mensaje: 'Gestiona tu cuenta, tus rutas guardadas y tus logros.',
    cerrarSesion: 'Cerrar sesión',
    cerrarSesionDetalle: 'Se borrarán tus itinerarios y pendientes guardados en este dispositivo.',
  },
  auth: {
    comun: {
      mostrarContrasena: 'Mostrar contraseña',
      ocultarContrasena: 'Ocultar contraseña',
      volver: 'Volver',
    },
    login: {
      titulo: 'Inicia sesión',
      subtitulo: 'Entra para guardar tus itinerarios y seguir tus viajes.',
      correo: 'Correo',
      correoMarcador: 'tucorreo@ejemplo.com',
      contrasena: 'Contraseña',
      contrasenaMarcador: 'Tu contraseña',
      enviar: 'Entrar',
      enviando: 'Entrando…',
      sinCuenta: '¿Aún no tienes cuenta?',
      crearCuenta: 'Crear una cuenta',
      avisoEnlace: 'Aviso de privacidad',
    },
    registro: {
      titulo: 'Crea tu cuenta',
      subtitulo: 'Regístrate para descubrir y guardar rutas en Aguascalientes.',
      nombre: 'Nombre',
      nombreMarcador: 'Cómo te llamas',
      nombreAyuda: 'Entre 2 y 80 caracteres',
      correo: 'Correo',
      contrasena: 'Contraseña',
      contrasenaAyuda: 'Mínimo 8 caracteres',
      acepto: 'Acepto el aviso de privacidad',
      leerAviso: 'Leer el aviso de privacidad',
      enviar: 'Crear cuenta',
      enviando: 'Creando cuenta…',
      yaTengoCuenta: '¿Ya tienes cuenta?',
      entrar: 'Inicia sesión',
    },
    aviso: {
      titulo: 'Aviso de privacidad',
      versionEtiqueta: 'Versión',
      intro:
        'Este aviso describe cómo Trekko trata tu información. Es un borrador editable que el equipo legal debe validar antes de publicarse.',
      ubicacionTitulo: 'Uso de tu ubicación',
      ubicacion:
        'Usamos tu ubicación únicamente mientras usas la app, para mostrarte lugares, negocios y rutas cercanas. No rastreamos tu ubicación en segundo plano ni cuando la app está cerrada.',
      anonimizacionTitulo: 'Información compartida con terceros',
      anonimizacion:
        'Los datos que compartimos con terceros se agrupan y anonimizan, de modo que no permiten identificarte. Nunca vendemos tus datos personales.',
      datosTitulo: 'Tus datos y tus opciones',
      datos:
        'Puedes consultar y actualizar tu perfil desde la app. Al cerrar sesión se borran de este dispositivo tus itinerarios y operaciones pendientes; el catálogo de lugares se conserva para que sigas consultándolo sin conexión.',
      aceptacion: 'Al crear una cuenta confirmas que leíste y aceptas este aviso.',
    },
    errores: {
      titulo: 'No pudimos continuar',
      generico: 'Revisa tus datos e inténtalo de nuevo',
      demasiadosIntentos: 'Demasiados intentos, espera un momento',
      cuentaSuspendida: 'Tu cuenta está suspendida. Contacta a soporte',
      sinConexion:
        'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
      correoRequerido: 'Escribe tu correo',
      correoInvalido: 'Escribe un correo válido',
      contrasenaRequerida: 'Escribe tu contraseña',
      contrasenaCorta: 'La contraseña debe tener al menos 8 caracteres',
      contrasenaLarga: 'La contraseña es demasiado larga (máximo 72 bytes)',
      nombreRequerido: 'Escribe tu nombre',
      nombreCorto: 'El nombre debe tener al menos 2 caracteres',
      nombreLargo: 'El nombre no puede superar 80 caracteres',
      avisoRequerido: 'Acepta el aviso de privacidad para continuar',
    },
  },
  comun: {
    cargando: 'Cargando…',
    reintentar: 'Reintentar',
    sinConexion: 'Sin conexión',
    sinConexionDetalle: 'Revisa tu red. Mientras tanto verás la información guardada.',
    error: 'Algo salió mal',
    errorDetalle: 'Inténtalo de nuevo en unos momentos.',
    vacio: 'Todavía no hay nada aquí',
    vacioDetalle: 'Cuando haya contenido, aparecerá en esta pantalla.',
    errorDeCampo: 'Revisa este campo',
  },
} as const;

type Hojas<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Hojas<T[K]>}`;
}[keyof T & string];

/** Claves válidas con autocompletado (`'pestanas.inicio'`, …). */
export type ClaveCadena = Hojas<typeof cadenas>;

/**
 * Versión del aviso de privacidad mostrado por la app (FRONT-03). El texto vive
 * en `cadenas.auth.aviso` como borrador editable; al validarlo legalmente se
 * actualiza esta versión.
 */
export const VERSION_AVISO_PRIVACIDAD = '2026-11-24';

function buscar(clave: string): unknown {
  return clave
    .split('.')
    .reduce<unknown>(
      (nodo, parte) =>
        typeof nodo === 'object' && nodo !== null
          ? (nodo as Record<string, unknown>)[parte]
          : undefined,
      cadenas,
    );
}

/** Devuelve la cadena de la clave dada. */
export function t(clave: ClaveCadena): string {
  const valor = buscar(clave);
  return typeof valor === 'string' ? valor : clave;
}
