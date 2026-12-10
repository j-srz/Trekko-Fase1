# FRONT-11 — Verificación, reportes, modos y portal del anfitrión (Fase 2)

**Fase:** 2 · **Depende de:** BACK-11 · **Spec origen:** §2.6, §3.7.3, §5.1, §5.2, §6.3, RF-18…21 · **CU:** 11, 12

## 1. Objetivo
Perfil Verificado, reportar usuarios, cambio de modos (Explorador/Creador/Anfitrión) y herramientas del anfitrión dentro de la app (reclamar negocio, editar ficha, promociones, estadísticas, validar canjes).

## 2. Archivos permitidos
`apps/mobile/app/{verificacion,reporte,negocio}/**`, `apps/mobile/app/(tabs)/perfil.tsx` (solo selector de modo), `apps/mobile/src/features/{verificacion,reportes,modos,anfitrion}/**`.

## 3. Tareas

1. **Selector de modo:** en Perfil, muestra solo los roles que el usuario posee (`roles`); `POST /perfil/modo`; la navegación y las acciones disponibles cambian según `modoActivo` sin cerrar sesión.
2. **Verificación de identidad:** flujo guiado (tipo de documento → captura con cámara → **subida directa con URL prefirmada** al almacén; la imagen no pasa por el API) → estado `pendiente/aprobada/rechazada`. Aviso explícito de uso y plazo de eliminación (30 días). Insignia de Perfil Verificado visible en tarjetas de grupos.
3. **Reportar usuario:** desde el perfil de un miembro o del viaje: motivo, gravedad (leve/grave), descripción ≤ 1000; confirmación; sin revelar al reportado quién reportó. Manejo de `409` (ya reportado) y `429`.
4. **Anfitrión — reclamar negocio:** buscar mi negocio → "Reclamar" → ingresar código de 6 dígitos recibido por WhatsApp (5 intentos, 10 min) → rol Anfitrión.
5. **Anfitrión — panel en la app:** editar contacto/nombre (E-21), ver **estadísticas** (básicas gratis; completas con Premium, con vista bloqueada y mensaje claro si no hay plan), **promociones** (CRUD solo con Premium), y **escáner QR** para validar canjes (`/canjes/validar`) con resultado claro (válido / ya usado / expirado) por texto + icono.
6. **Estados y robustez:** botones deshabilitados durante envío, `Reintentar` ante fallo de red, estados vacíos/errores en todas las pantallas; sin duplicar envíos (idempotencia donde aplique).
7. **Pruebas:** modo cambia navegación; verificación sube sin pasar por el API (mock del almacén); reporte duplicado; reclamo con código inválido/vencido; promoción sin Premium muestra bloqueo; validación de QR usado.

## 4. Criterios de aceptación
- [ ] Un usuario con varios roles alterna de modo sin reiniciar sesión.
- [ ] La imagen de identidad nunca se envía al API ni se guarda en el dispositivo tras la subida.
- [ ] Las vistas Premium muestran el bloqueo accesible cuando no hay plan.
- [ ] Pruebas y lint verdes.

## 5. Prohibido
Guardar la imagen del documento en el dispositivo después de subirla · mostrar al reportado la identidad de quien reporta · habilitar herramientas de anfitrión sin el rol.
