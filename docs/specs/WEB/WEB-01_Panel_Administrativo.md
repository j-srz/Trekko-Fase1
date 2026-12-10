# WEB-01 — Panel administrativo web (Fase 2)

**Fase:** 2 · **Depende de:** QA-01 H4 aprobado, BACK-11 aprobado · **Rama de implementación:** `step/WEB-01`  
**Spec origen:** solicitud del usuario, `CONTRATO_API_REST` §2–§4, DB-07, BACK-11 y `01_REGLAS_GLOBALES_Y_ESTRUCTURA.md` §2–§4.

## 1. Objetivo

Crear una aplicación administrativa independiente para navegador, separada de Expo y de la app móvil, que permita consultar cuentas, POIs, reportes e itinerarios desde una sesión con rol `admin`. El panel muestra métricas y actualiza sus indicadores automáticamente cada 10 segundos.

## 2. Alcance y reglas

- Frontend independiente en `apps/admin`, con React, Vite y TypeScript. No importa Expo, React Native, WatermelonDB ni código de pantallas móviles.
- El panel usa la API NestJS existente. `POST /auth/login` es la única entrada de autenticación; tanto el frontend como los endpoints administrativos verifican el rol `admin`. La autorización del backend es obligatoria y no depende de ocultar controles en la UI.
- Los tokens se mantienen solo en memoria; no se guardan en `localStorage`, `sessionStorage` ni en archivos del repositorio. El cliente usa `POST /auth/refresh` ante `TOKEN_EXPIRADO`, con un solo refresh concurrente; al recargar la página se solicita iniciar sesión otra vez. Logout usa `POST /auth/logout`.
- No se crea una cuenta, contraseña o bypass exclusivo del panel. En particular, `admin/1234` no se incluye como credencial ni como valor de respaldo. Se usa una cuenta admin existente provisionada por el mecanismo de configuración del API.
- Los contadores se basan en datos persistidos, no en usuarios conectados: cuenta activa = `usuario.estado = 'activa'`; POI activo = `poi.activo = true`; itinerario activo = `itinerario.deleted_at IS NULL`; reporte pendiente = `reporte.estado = 'abierto'`.
- El panel muestra cuentas por estado (`activa`, `suspendida`, `bloqueada`) y permite buscarlas. No cambia estados directamente; las sanciones se aplican exclusivamente mediante la revisión de reportes y las reglas de BACK-11.
- El panel muestra POIs activos e inactivos y permite activar u ocultar un POI individual. No incluye una acción masiva de ocultar todos ni borrado físico.
- El panel permite revisar reportes abiertos, validados y descartados. Validar conserva la aplicación de sanciones definida por BACK-11; descartar cierra el reporte sin aplicar sanción.
- El panel lista itinerarios no eliminados en modo de solo lectura. “Activo” no significa que el viaje esté ocurriendo en este momento; no se agregan estados de itinerario ni acciones de modificación/borrado.
- Los listados son paginados y filtrables. Las consultas SQL permanecen en `repositories/` y ningún módulo accede directamente a tablas de otro módulo.
- Cada 10 segundos se actualizan los contadores mientras la pestaña del navegador está visible y hay sesión. No se consultan periódicamente las páginas de tablas; estas se recargan al abrirlas, cambiar filtros o solicitar actualización. Se cancelan o evitan solicitudes solapadas y los errores se muestran explícitamente.
- El origen de API se configura con `VITE_API_URL`, sin secretos. CORS permite explícitamente el origen del panel. El build web se sirve como aplicación de navegador separada; no se integra en la app móvil.
- No se requieren cambios de esquema: los campos de estado y borrado lógico se definen en migraciones existentes y DB-07.

## 3. Archivos permitidos

- `docs/specs/WEB/WEB-01_Panel_Administrativo.md`
- `docs/specs/00_LEEME_INDICE_Y_PROTOCOLO.md`
- `docs/specs/CONTRATO_API_REST.md`
- `apps/admin/**`
- `apps/api/src/modules/auth/**`
- `apps/api/src/modules/catalogo/**`
- `apps/api/src/modules/rutas/**`
- `apps/api/test/admin-*.e2e-spec.ts`
- `apps/api/.env.example` (solo si hace falta documentar el origen web permitido)
- `.github/workflows/ci.yml`
- `docs/DECISIONES.md`
- `docs/PROGRESO.md`
- `MODIFICACIONES.md`

No se modifican archivos de `apps/mobile`, migraciones, seeds ni credenciales locales. Cualquier archivo adicional debe justificarse en `docs/DECISIONES.md` antes de crearlo.

## 4. Tareas

1. Añadir a la API `GET /admin/usuarios` con paginación, búsqueda y filtro por estado; devolver únicamente los campos necesarios para administración y el total filtrado.
2. Añadir `GET /admin/pois` paginado y filtrable por activo/búsqueda. Extender `PATCH /admin/pois/:id` para aceptar `activo: boolean` y permitir activar u ocultar un POI individual.
3. Añadir `GET /admin/itinerarios` paginado para itinerarios con `deleted_at IS NULL`, con datos mínimos del propietario y el resumen del itinerario.
4. Completar A-10: `GET /admin/reportes` admite paginación/filtro por estado y `POST /admin/reportes/:id/descartar` permite descartar un reporte abierto. Mantener `POST /admin/reportes/:id/validar` y su sanción exactamente según BACK-11. Resolver un reporte que ya no está abierto responde `409 ESTADO_INVALIDO`.
5. Documentar las rutas, filtros, formas paginadas y errores en `CONTRATO_API_REST.md` y Swagger; proteger cada ruta con `@Roles(Rol.Admin)`.
6. Implementar la SPA con login/logout, control de sesión en memoria, rutas protegidas, resumen, tablas paginadas de cuentas/POIs/reportes/itinerarios, filtros y confirmación para ocultar o reactivar un POI y resolver un reporte.
7. Actualizar solo los contadores del resumen cada 10 segundos según las reglas de visibilidad de §2. Mostrar estado de actualización, error y acción de reintento sin ocultar datos obsoletos como si fueran actuales.
8. Agregar pruebas API para no-admin/admin, paginación/filtros, transiciones de estado de POI y resolución de reportes; pruebas web para login/rol, estados de carga/error, acciones confirmadas y actualización periódica.
9. Añadir typecheck, lint, pruebas y build del workspace web a CI. Registrar versiones exactas de dependencias compatibles con el monorepo antes de instalarlas.

## 5. Criterios de aceptación

- [ ] La app administrativa se ejecuta y compila como frontend de navegador independiente, sin importar ni modificar la app móvil.
- [ ] No existe una credencial hardcodeada ni un usuario de demostración con contraseña conocida; una sesión sin rol admin no accede a datos ni acciones administrativas.
- [ ] Los tokens no quedan persistidos en almacenamiento web; logout revoca la sesión según el API.
- [ ] Los contadores concuerdan con las definiciones de actividad de §2 y se actualizan cada 10 segundos solo con la pestaña visible.
- [ ] Cada lista pagina, filtra y muestra correctamente su estado vacío, carga y error.
- [ ] Un admin puede ocultar/reactivar POIs individualmente; no hay acción global ni borrado físico.
- [ ] Validar un reporte ejecuta las reglas BACK-11; descartar lo cierra sin sancionar; ambas acciones quedan identificadas por el admin en auditoría.
- [ ] Los itinerarios se consultan en modo de solo lectura y solo se incluyen los no eliminados.
- [ ] API: typecheck, lint, lint:arch, pruebas dirigidas y build pasan. Web: typecheck, lint, pruebas y build pasan. CI incluye ambas verificaciones.
- [ ] No se añadieron migraciones ni se alteró el comportamiento de Expo/móvil.

## 6. Fuera de alcance

- Iniciar este paso antes de la aprobación de QA-01 H4 y BACK-11, salvo la excepción humana documentada en §8.
- Cambiar roles, autenticación, sanciones o estados fuera de las reglas existentes.
- Presencia/usuarios online, notificaciones push o WebSocket; el MVP usa polling cada 10 segundos.
- Borrado físico, ocultación masiva de POIs, modificación/eliminación de itinerarios, despliegue en un proveedor o dominio específico.
- Cambios de base de datos, migraciones, seeds, app móvil o portal de anfitriones.

## 7. Decisiones confirmadas para el alcance

- Aplicación React + Vite + TypeScript independiente para navegador.
- Autenticación mediante el login y el rol admin existentes; no incluir `admin/1234`.
- Actualización de contadores por polling cada 10 segundos.
- “Cuenta activa” significa cuenta habilitada (`estado = activa`); no es presencia online.
- Ocultar POIs individualmente; itinerarios solo se consultan.
- Las cuentas se consultan y filtran, sin suspender/reactivar manualmente; sanciones y bloqueos solo se aplican al validar reportes según BACK-11.
- Un reporte abierto se puede validar o descartar; descartar lo cierra sin sanción.

Especificación aprobada por el humano el 2026-12-07.

## 8. Excepción y entrega parcial autorizadas

El humano autorizó el 2026-12-07 iniciar WEB-01 antes de aprobar QA-01 H4 y completar BACK-11. Esta excepción permite avanzar código, pero no declara cumplidos esos pasos.

El primer tramo se limita a resumen, cuentas, POIs e itinerarios usando el esquema y capacidades disponibles. La revisión/resolución de reportes queda diferida hasta que existan DB-07/BACK-11; no se inventan tablas, estados, endpoints ni reglas de sanción. La rama `step/WEB-01` se crea desde el HEAD actual de `step/SEC-01` para preservar el worktree sucio; esta base distinta de `main` queda registrada como desviación.

Los criterios de aceptación originales permanecen vigentes para declarar WEB-01 completo. Este tramo es parcial y no se considera finalizado ni aprobado.
