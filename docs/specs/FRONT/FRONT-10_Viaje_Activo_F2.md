# FRONT-10 — Viaje Activo (Fase 2)

**Fase:** 2 · **Depende de:** FRONT-09, BACK-10 · **Spec origen:** §3.6.4, §3.8.3 (Viaje Activo), §3.8.4, §3.10, RF-12, RF-13, RF-14, RNF-02 · **CU:** 08, 09

## 1. Objetivo
Pantalla `viaje/[id]` en tiempo real: sala del grupo, cuenta regresiva de tolerancia, evento actual, votación, alertas, asistencia con código rotativo **sin conexión**, botón SOS y resumen final. Leer `contratos/CONTRATO_WS_SYNC_TOTP.md` §2–§4 completo.

## 2. Archivos permitidos
`apps/mobile/app/viaje/[id].tsx`, `apps/mobile/src/features/viaje/**`, `apps/mobile/src/core/sync/handlers/**` (tipos `asistencia.registrar`, `voto.emitir`), esquema WatermelonDB (`viaje_local`, `eventos_viaje_local`, `contactos_confianza`).

## 3. Estructura

```
features/viaje/{components/{CuentaRegresiva,EventoActual,Votacion,AlertaViaje,CodigoRotativo,IngresoCodigo,BotonSOS,ResumenViaje,MiembrosPresentes}.tsx,
  hooks/{useViajeSocket,useViajeEstado,useReloj,useCodigoTotp}.ts,
  services/{viaje-socket.service.ts, totp.service.ts, asistencia.service.ts, sos.service.ts}, maquina-estados.ts, types.ts}
```

## 4. Tareas

1. **Socket (`viaje-socket.service.ts`):** Socket.IO en `/ws`, namespace `/viaje`, `auth.token` con el access token (reconectar con token nuevo si expira); entra con `grupo:unirse`; reconexión automática reenviando el estado. Nombres de evento solo desde una constante compartida con `contracts`.
2. **Reloj:** calcula `desfase = servidorAhora − Date.now()` en cada evento y lo usa para **todos** los temporizadores (tolerancia, cierre de votación). El cliente nunca decide transiciones.
3. **Máquina de estados espejo (`maquina-estados.ts`):** solo para **mostrar** la pantalla correcta por estado (`en_espera`, `activo`, `en_votacion`, `finalizado`, `resenado`, `cancelado`); la fuente de verdad es el servidor.
4. **Llegada y TOTP (`totp.service.ts`):** implementación RFC 6238 (HMAC-SHA1, 6 dígitos, paso 180 s) con `expo-crypto`, **validada con los mismos vectores** que el backend. **Solo el organizador ve `CodigoRotativo`**; los demás usan `IngresoCodigo`. Validación local contra el secreto de SecureStore (ventana ±1) para dar feedback inmediato sin red.
5. **Asistencia (`asistencia.service.ts`):** con red emite `viaje:llegada`; **sin red** guarda en `cola_sync` un `asistencia.registrar` con `ocurridoEn` real, ubicación y código, y muestra "Asistencia registrada, se confirmará al recuperar señal". El servidor re-verifica ventana y ubicación; si rechaza, se muestra el motivo.
6. **Votación (`Votacion`):** botones "A favor/En contra" (deshabilitados tras votar), conteo en vivo, cuenta regresiva a `votacionCierraEn`; si no hay red se encola `voto.emitir`. Organizador: UI de **desempate** cuando llegue `pendiente_desempate`.
7. **Evento actual y alertas:** muestra el POI, hora estimada, y `viaje:alerta` (tolerancia, retraso, horario bloqueado, alternativa) con texto + icono + vibración/sonido opcional; accesibles para lector de pantalla (`accessibilityLiveRegion="assertive"` en alertas críticas).
8. **Modo sin conexión:** el itinerario del viaje y la ruta quedan en local desde que se une; si cae la red se muestra `Banner` y se opera con la cola. Al volver, `POST /sync` reconcilia.
9. **SOS (`sos.service.ts`):** botón siempre visible; acciones: **llamar al 911**, **enviar mi ubicación e itinerario** por SMS/compartir a **contactos de confianza** (guardados localmente, configurables en Perfil; nunca subidos al servidor sin consentimiento). La ubicación se obtiene **solo al pulsar** SOS (foreground).
10. **Resumen y cierre:** `viaje:finalizado` → pantalla de resumen y acceso directo a reseñas por POI y calificación entre viajeros.
11. **Permisos y privacidad:** ubicación solo en primer plano y solo en acciones del usuario; no se muestra la ubicación de otros miembros.
12. **Pruebas:** TOTP con vectores RFC y compatibilidad con el backend (fixture compartido); simulación de socket (mock) del flujo en_espera→activo→votación→finalizado; voto offline encolado y sync; desfase de reloj de 2 min no altera la cuenta regresiva; solo el organizador ve el código; SOS arma los enlaces correctos; reconexión restablece el estado.

## 5. Criterios de aceptación
- [ ] Flujo completo con 2 dispositivos de prueba contra un backend local.
- [ ] Asistencia sin señal queda registrada y se confirma al sincronizar.
- [ ] Todos los temporizadores usan la hora del servidor.
- [ ] SOS funciona sin sesión de red (llamada y SMS).
- [ ] Pruebas y lint verdes; accesibilidad de alertas verificada.

## 6. Prohibido
Mostrar el código TOTP a miembros que no son organizador · confiar en la hora del dispositivo · enviar coordenadas de un miembro a los demás · ubicación en segundo plano.
