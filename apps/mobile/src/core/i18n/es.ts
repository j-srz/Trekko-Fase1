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
    directorio: 'Directorio',
    itinerario: 'Itinerario',
    perfil: 'Cuenta',
    mapa: 'Mapa',
  },
  directorio: {
    subtitulo: 'Lugares, rutas y hospedajes para tu viaje',
    opciones: 'opciones para explorar',
    verMapa: 'Ver en el mapa',
  },
  inicio: {
    buscadorEtiqueta: 'Buscar lugares',
    buscadorMarcador: 'Nombre o descripción',
    limpiarBusqueda: 'Limpiar búsqueda',
    filtros: 'Filtros',
    limpiarFiltros: 'Limpiar filtros',
    datosDel: 'Datos actualizados al',
    sinSincronizar: 'Aún no se ha sincronizado el directorio',
    cargando: 'Cargando lugares…',
    vacioTitulo: 'Todavía no hay lugares',
    vacioDetalle: 'Conéctate para descargar el directorio de lugares.',
    sinResultadosTitulo: 'No encontramos lugares',
    sinResultadosDetalle: 'Prueba con otra búsqueda o quita algunos filtros.',
    originalsTitulo: 'Trekko Originals',
    originalsDetalle: 'Rutas curadas por el equipo de Trekko. Próximamente.',
    verFicha: 'Ver la ficha del lugar',
    seccionLugares: 'Lugares para descubrir',
    seccionHospedaje: 'Dónde hospedarte',
    verTodos: 'Ver todos',
  },
  itinerarios: {
    titulo: 'Itinerarios',
    misItinerarios: 'Mis itinerarios',
    crear: 'Crear itinerario',
    nuevo: 'Nuevo itinerario',
    originalsTitulo: 'Trekko Originals',
    originalsDetalle: 'Rutas curadas por el equipo de Trekko para conocer Aguascalientes.',
    sinRutas: 'Aún no hay rutas guardadas. Conéctate para descargarlas.',
    sinRutasGuardadas: 'Todavía no hay rutas publicadas disponibles.',
    verRuta: 'Ver ruta',
    volver: 'Volver',
    formulario: {
      titulo: 'Arma tu itinerario',
      municipio: 'Municipio',
      fecha: 'Fecha del viaje',
      fechaMarcador: 'AAAA-MM-DD',
      fechaAyuda: 'Elige hoy o una fecha futura',
      duracion: 'Duración disponible (horas)',
      duracionAyuda: 'Entre 1 y 14 horas',
      presupuesto: 'Presupuesto (MXN)',
      presupuestoAyuda: 'Mayor que cero',
      intereses: 'Intereses',
      interesesAyuda: 'Si no eliges ninguno, se consideran todas las categorías',
      incluirHospedaje: 'Incluir hospedaje',
      dividirDias: 'Permitir dividir en dos días',
      generar: 'Generar itinerario',
      generando: 'Generando itinerario…',
      editar: 'Editar parámetros',
    },
    validacion: {
      municipio: 'Elige un municipio',
      fechaRequerida: 'Escribe la fecha del viaje',
      fechaInvalida: 'Usa el formato AAAA-MM-DD',
      fechaPasada: 'La fecha no puede ser anterior a hoy',
      duracion: 'Escribe una duración entre 1 y 14 horas',
      presupuesto: 'Escribe un presupuesto mayor que cero',
      catalogoVacio: 'Necesitas descargar el catálogo de municipios y categorías con conexión.',
    },
    resultado: {
      titulo: 'Tu itinerario',
      total: 'Costo total',
      duracionTotal: 'Duración total',
      dentroPresupuesto: 'Dentro de tu presupuesto',
      fueraPresupuesto: 'Supera tu presupuesto',
      desglose: 'Desglose de costos',
      guardar: 'Guardar itinerario',
      guardando: 'Guardando itinerario…',
      pendiente: 'Pendiente de sincronizar',
      guardado: 'Itinerario guardado en este dispositivo',
      sinParadas: 'No encontramos lugares para estos parámetros.',
      candidatos: 'Calculado con',
      lugaresGuardados: 'lugares guardados',
      omitidos: 'lugares omitidos por falta de datos',
    },
    local: {
      titulo: 'Calculado sin conexión',
      conFecha: 'Calculado con datos de',
      sinFecha: 'Calculado con los datos guardados; aún no hay una fecha de sincronización.',
      sugerenciaOffline: 'Abre las fichas con conexión para completar horarios y duraciones.',
    },
    desglose: {
      accesos: 'Accesos y actividades',
      comida: 'Comida',
      compras: 'Compras',
      hospedaje: 'Hospedaje',
      traslados: 'Traslados',
      total: 'Total',
    },
    parada: {
      dia: 'Día',
      llegada: 'Llegada',
      duracion: 'Duración',
      costo: 'Costo',
      traslado: 'Traslado',
      sinTraslado: 'Primera parada del día',
      verLugar: 'Ver el lugar',
      km: 'km',
      minutos: 'min',
    },
    alertas: {
      titulo: 'Avisos',
      advertencias: 'Advertencias',
      sugerencias: 'Sugerencias',
      verAlternativa: 'Ver alternativa',
      dividirDias: 'Dividir en dos días',
    },
    sync: {
      pendiente: 'Pendiente de sincronizar',
      ok: 'Sincronizado',
      rechazada: 'No se pudo sincronizar',
      motivo: 'Motivo',
      ayuda: 'Se enviará automáticamente cuando recuperes conexión.',
    },
    lista: {
      cargando: 'Cargando itinerarios…',
      vacioTitulo: 'Todavía no tienes itinerarios',
      vacioDetalle: 'Crea uno con tus intereses, presupuesto y tiempo disponible.',
      creado: 'Creado',
      verDetalle: 'Ver itinerario',
      eliminar: 'Eliminar itinerario',
      eliminando: 'Eliminando…',
      eliminarConfirmacion:
        'El itinerario se borrará de este dispositivo y del servidor cuando haya conexión.',
      sinTitulo: 'Itinerario del',
    },
    detalle: {
      titulo: 'Detalle del itinerario',
      cargando: 'Cargando itinerario…',
      noEncontrado: 'No encontramos este itinerario',
      noEncontradoDetalle: 'Puede que lo hayas eliminado de este dispositivo.',
      eliminar: 'Eliminar itinerario',
      volverLista: 'Volver a mis itinerarios',
    },
    rutas: {
      titulo: 'Rutas de Trekko',
      autor: 'Autor',
      paradas: 'Paradas',
      usos: 'usos',
      costo: 'Costo estimado',
      duracion: 'Duración estimada',
      fecha: 'Fecha del viaje',
      fechaMarcador: 'AAAA-MM-DD',
      usar: 'Usar esta ruta',
      usando: 'Guardando ruta…',
      offlineAviso:
        'Se guardará en tu dispositivo y se enviará al servidor cuando recuperes conexión. El uso de la ruta se contabilizará entonces.',
      sinParadas: 'Esta ruta no tiene paradas disponibles.',
      cargando: 'Cargando ruta…',
      noEncontrada: 'No encontramos esta ruta',
      noEncontradaDetalle: 'Vuelve al inicio y elige otra ruta de Trekko Originals.',
      incompleta:
        'Faltan datos de algunos lugares de la ruta. Ábrela con conexión para completarla.',
      guardada: 'Itinerario creado desde la ruta',
      parada: 'Parada',
      verFicha: 'Ver ficha del lugar',
      sinLugar: 'Lugar no disponible sin conexión',
      comunitaria: 'Ruta comunitaria',
      destinos: 'destinos',
      enTotal: 'en total',
      mapaTitulo: 'Mapa de la ruta',
      mapaProximamente: 'Vista del mapa próximamente',
      guardar: 'Guardar',
      iniciar: 'Iniciar ruta',
    },
    unidades: {
      hora: 'h',
      minuto: 'min',
      pesos: 'MXN',
    },
  },
  catalogo: {
    dias: {
      lun: 'Lunes',
      mar: 'Martes',
      mie: 'Miércoles',
      jue: 'Jueves',
      vie: 'Viernes',
      sab: 'Sábado',
      dom: 'Domingo',
    },
    estado: {
      abierto: 'Abierto ahora',
      cerrado: 'Cerrado',
      desconocido: 'Horario no disponible',
    },
    pesos: 'pesos',
    sinCosto: 'Sin costo',
    costoAproximado: 'Costo aproximado',
    sinResenas: 'Sin reseñas aún',
    unaResena: '1 reseña',
    resenas: 'reseñas',
    deCinco: 'de 5',
    destacado: 'Destacado',
    horario: 'Horario',
    horarioNoDisponible: 'Horario no disponible',
    cerrado: 'Cerrado',
    todoElDia: '24 horas',
    excepciones: 'Excepciones',
    descripcion: 'Descripción',
    sinDescripcion: 'Sin descripción disponible',
    fotos: 'Fotos',
    fotoDe: 'Foto de',
    direccion: 'Dirección',
    sinDireccion: 'Dirección no disponible',
    duracion: 'Duración de la visita',
    minutos: 'min',
    puntoSeguro: 'Punto seguro',
    negocio: 'Negocio',
    verificado: 'Verificado',
    comoLlegar: 'Cómo llegar',
    ubicacionMapa: 'Ubicación en el mapa',
    mapaVistaPrevia: 'Vista previa del mapa',
    guardar: 'Guardar',
    volver: 'Volver',
    fichaNoEncontrada: 'No encontramos este lugar',
    fichaNoEncontradaDetalle: 'Vuelve al inicio y elige otro lugar del directorio.',
    errorAlAbrirEnlace: 'No pudimos abrir el enlace en este dispositivo.',
    contacto: {
      whatsapp: 'WhatsApp',
      llamar: 'Llamar',
    },
    filtros: {
      titulo: 'Filtros',
      categorias: 'Categorías',
      municipio: 'Municipio',
      todos: 'Todos',
      costoMaximo: 'Costo máximo (MXN)',
      costoMaximoAyuda: 'Déjalo vacío para no limitar el costo',
      tiempoDisponible: 'Tiempo disponible',
      sinLimite: 'Sin límite',
      tiempoAviso:
        'Solo se muestran los lugares con duración conocida. Abre su ficha una vez con conexión.',
    },
  },
  mapa: {
    mensaje: 'Explora el mapa y descubre qué hay a tu alrededor.',
    cargando: 'Cargando lugares…',
    sinLugares:
      'No hay lugares en este radio. Prueba con otro municipio, otra categoría o amplía el radio.',
    bannerOfflineTitulo: 'Mapa limitado sin conexión',
    bannerOfflineMensaje:
      'El mapa base puede no cargar. Los pines guardados y sus fichas siguen disponibles.',
    errorTitulo: 'No pudimos actualizar el mapa',
    errorMensaje:
      'Revisa tu conexión e inténtalo de nuevo. Los pines guardados siguen visibles.',
    noDisponibleTitulo: 'El mapa no está disponible en este build',
    noDisponibleDetalle:
      'Este build no incluye la clave de Google Maps. El directorio, las fichas y tus guardados funcionan con normalidad.',
    centradoEn: 'Centrado en',
    miUbicacion: 'tu ubicación',
    distanciaA: 'A',
    metros: 'm',
    kilometros: 'km',
    km: 'km',
    unLugar: '1 lugar en esta zona',
    lugares: 'lugares en esta zona',
    grupoAccesible: 'Acerca el mapa para ver los lugares de esta zona',
    ubicacion: {
      titulo: 'Usa tu ubicación',
      detalle:
        'Solo la usamos mientras usas la app, para centrar el mapa y calcular distancias. Puedes explorar sin activarla.',
      boton: 'Usar mi ubicación',
      solicitando: 'Obteniendo tu ubicación…',
      denegadaTitulo: 'Ubicación desactivada',
      denegadaDetalle:
        'Puedes seguir explorando el mapa; el centro y los pines se ajustan al municipio.',
      denegadaPermanenteDetalle:
        'El permiso está bloqueado en los ajustes del sistema. Ábrelos para activar la ubicación; mientras tanto puedes explorar el mapa por municipio.',
      abrirAjustes: 'Abrir ajustes',
      error: 'No pudimos obtener tu ubicación. Revisa los permisos o el GPS del dispositivo.',
      centrar: 'Centrar en mi ubicación',
    },
    filtros: {
      categorias: 'Categorías',
      abiertoAhora: 'Abierto ahora',
      radio: 'Radio',
      municipio: 'Municipio',
      miUbicacion: 'Mi ubicación',
      limpiar: 'Limpiar filtros',
    },
    categorias: {
      restaurante: 'Comida',
      hospedaje: 'Hospedaje',
      artesania: 'Artesanía',
      atractivo: 'Cultura',
      aventura: 'Aventura',
      guia: 'Guías',
      otras: 'Otros',
    },
    hoja: {
      cerrar: 'Cerrar',
      verFicha: 'Ver ficha',
    },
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
    volver: 'Volver',
    paso: 'Paso',
    de: 'de',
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
