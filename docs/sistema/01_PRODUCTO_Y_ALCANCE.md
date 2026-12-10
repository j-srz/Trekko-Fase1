# 01 · Producto y alcance

**Estado:** ✅ definido · 🟡 implementación parcial de Fase 1 · ⬜ Fase 2

---

## 1. Qué es Trekko

Plataforma móvil de turismo para Aguascalientes y sus Pueblos Mágicos que centraliza la oferta local, permite generar itinerarios con costo y duración estimados y, en su evolución, conecta viajeros en grupos con reputación verificable.

**Problema:** la información turística está dispersa, el presupuesto se calcula a mano y el comercio local no tiene presencia digital accesible.

**Propuesta:** directorio geolocalizado + generador de itinerarios + contacto directo (WhatsApp/llamada) + funcionamiento sin conexión. La capa social y de gamificación es Fase 2.

---

## 2. Usuarios y perfiles

| Perfil | Rol técnico | Qué hace | Estado |
|---|---|---|---|
| Explorador | `explorador` | Consulta directorio, genera y guarda itinerarios, usa el mapa | ✅ |
| Creador | `creador` | Publica rutas comunitarias con créditos de autoría | 🟡 Backend listo, sin pantalla móvil |
| Anfitrión | `anfitrion` | Gestiona su negocio y suscripción Premium | 🟡 Backend listo, sin portal móvil |
| Entidad institucional | `institucional` | Consulta indicadores anonimizados | ⬜ Fase 2 |
| Administrador | `admin` | Opera catálogo, cuentas, suscripciones y panel web | 🟡 Panel parcial |

Los modos no se excluyen: una cuenta puede ser explorador, creador y anfitrión. El modo activo decide qué herramientas se muestran.

---

## 3. Alcance por fases

### Fase 1 (Meses 1–5)

Incluye:

- Cobertura de Aguascalientes, Calvillo, Real de Asientos, San José de Gracia y Pabellón de Hidalgo.
- Directorio de POIs con ubicación, horario, costo y contacto directo.
- Generador de itinerarios con costo y duración.
- Autenticación JWT con refresh rotatorio.
- Offline-First para consulta y guardado.
- Alta de negocios afiliados por el equipo y cobro de suscripción por enlace de pago.
- Perfil de prestador, alta de negocio, servicios, actividades, rentas, horarios y fotos.
- Varias tarifas por lugar/evento (adulto, niño, estudiante, etc.).
- Reseñas y aportes con moderación, y duración observada.
- Rutas con autoría, copia y derivadas.
- Panel interno de operación (hoy panel web administrativo).

Fuera de Fase 1:

- Reservas y pagos de servicios turísticos.
- Módulo social y grupos.
- Gamificación.
- Portal avanzado del prestador (estadísticas, promociones); el alta y gestión básica sí es F1.
- Expansión a otros estados.
- Versión web pública.

### Fase 2

Grupos públicos, Viaje Activo, votaciones, check-in offline con TOTP, reseñas verificadas, gamificación, portal de anfitriones, moderación, verificación de identidad y analítica institucional.

> **Corrección 2026-12-09:** el humano pidió que el **prestador** (antes “anfitrión”) entre completo a Fase 1: perfil, alta de negocio, lugar, servicios/actividades, horarios, fotos, precios y suscripción. Esto mueve parte de RF-18 de Fase 2 a Fase 1 y agrega las entidades `prestador`, `servicio` y `actividad`. Ver `docs/planes/CORRECCIONES-MODELO-2026-12-09.md`.
>
> **Decisión pendiente:** el modelo de datos nuevo propone adelantar **eventos** a Fase 1. No está aprobado. Las **reseñas, aportes y favoritos sí quedaron aprobados en Fase 1** (2026-12-09).

---

## 4. Requerimientos funcionales

| ID | Requerimiento | Fase | Estado | Nota |
|---|---|---|---|---|
| RF-01 | Registro con correo/contraseña o auth social | 1 | 🟡 | Solo correo; Google omitido con autorización |
| RF-02 | Login JWT + refresh con rotación | 1 | ✅ | Access 15 min, refresh 30 días |
| RF-03 | Directorio con filtros de categoría, costo, municipio y distancia | 1 | ✅ | Distancia en mapa; filtros locales |
| RF-04 | Ficha con horario, costo, ubicación y contacto | 1 | 🟡 | UI lista; sin datos de contacto reales |
| RF-05 | Generar itinerario por municipio, fecha, duración, presupuesto e intereses | 1 | ✅ | Servidor y cliente |
| RF-06 | Estimar costo y duración (traslados, comida, accesos, hospedaje) | 1 | ✅ | Tabla 27 del PDF validada |
| RF-07 | Guardar y consultar itinerarios sin conexión | 1 | ✅ | WatermelonDB + cola |
| RF-08 | Alta de afiliados y cobro por enlace de pago | 1 | 🟡 | API y webhook; falta UI de afiliados |
| RF-09 | Crear, validar y publicar rutas comunitarias | 2 | 🟡 | Backend listo; sin pantalla |
| RF-10 | Publicar Grupos Públicos | 2 | ⬜ | — |
| RF-11 | Unirse a grupo sin duplicar y con cupo | 2 | ⬜ | — |
| RF-12 | Viaje Activo con tolerancia | 2 | ⬜ | — |
| RF-13 | Votar saltar evento o alternativa | 2 | ⬜ | — |
| RF-14 | Asistencia offline con código rotativo | 2 | ⬜ | — |
| RF-15 | Reseñas verificadas por check-in | 1 | 🟡 | Aprobado en F1 con moderación; check-in F1 |
| RF-16 | Calificación entre viajeros | 2 | ⬜ | — |
| RF-17 | Puntos, insignias, mapa personal y canjes | 2 | ⬜ | — |
| RF-18 | Portal self-service del negocio | 1 | 🟡 | Aprobado en F1: perfil, negocio, servicios, horarios, fotos y suscripción |
| RF-19 | Verificación voluntaria de identidad | 2 | ⬜ | — |
| RF-20 | Reportes y sanciones progresivas | 2 | ⬜ | — |
| RF-21 | Indicadores anonimizados | 2 | ⬜ | — |
| RF-22 | Prestador: perfil, negocio, servicios, horarios, fotos y suscripción | 1 | 🟡 | Corrección 2026-12-09 |
| RF-23 | Servicios, actividades y rentas con lugar o punto de encuentro | 1 | ⬜ | Corrección 2026-12-09 |
| RF-24 | Varias tarifas por lugar/evento | 1 | ⬜ | Corrección 2026-12-09 |
| RF-25 | Aportes de usuarios y duración observada | 1 | ⬜ | Corrección 2026-12-09 |
| RF-26 | Rutas con autoría, copia y derivadas | 1 | 🟡 | Backend parcial; reglas nuevas |

---

## 5. Requerimientos no funcionales

| ID | Categoría | Requerimiento | Estado | Evidencia / brecha |
|---|---|---|---|---|
| RNF-01 | Rendimiento | POIs cercanos < 1 s; caché inmediata | ✅ | k6: p95 33.62 ms con 312 POIs |
| RNF-02 | Disponibilidad | Funciones críticas sin conexión | 🟡 | POIs, itinerarios y sync sí; mapa base depende del SDK (D-14) |
| RNF-03 | Seguridad | HTTPS/WSS, bcrypt ≥ 10, tokens cortos, validación y rate limit | 🟡 | Todo salvo WSS (Fase 2) |
| RNF-04 | Privacidad | Aviso, ubicación solo en uso, anonimización | 🟡 | Aviso borrador; ARCO y anonimización pendientes |
| RNF-05 | Usabilidad | SUS ≥ 68 | ⬜ | 0 participantes |
| RNF-06 | Accesibilidad | WCAG 2.2 AA, VoiceOver/TalkBack, 4.5:1, 44 pt/48 dp | 🟡 | Auditoría local; falta dispositivo |
| RNF-07 | Escalabilidad | Monolito modular extraíble | ✅ | 7 módulos, fronteras con dependency-cruiser |
| RNF-08 | Mantenibilidad | TypeScript, pruebas, CI, documentación | 🟡 | CI definida pero nunca ejecutada |
| RNF-09 | Portabilidad | Una base iOS/Android; tablets | 🟡 | Tablets sin validar |
| RNF-10 | Integridad | Idempotencia y cupos transaccionales | 🟡 | Sync ✅; cupos son Fase 2 |

---

## 6. Métricas de éxito de Fase 1

| Indicador | Meta | Estado actual |
|---|---|---|
| POIs registrados | ≥ 300 verificados en campo | 0 (base vacía) |
| Negocios Premium | 15 / 40 / 75 | 0 |
| Encuestas y pruebas | 30+ encuestados, 5–8 pruebas | 0 |
| SUS | ≥ 68 | Sin datos |
| Generación de itinerario | ≤ 3 s | ✅ Muy por debajo |
| Disponibilidad | ≥ 99 % | No medida |

> La base vacía es una decisión de arranque limpio. Las metas se medirán cuando se cargue el levantamiento real.

---

## 7. Decisiones de producto

1. **Sin reservas ni pagos entre viajeros.** La pasarela solo cobra la suscripción Premium.
2. **Contacto directo** por WhatsApp o llamada; no hay mensajería interna.
3. **Offline-First** en lectura y guardado; el mapa base no se promete descargable hasta decidir D-14.
4. **Sin datos de demostración.** Todo dato debe ser real o marcarse `es_ejemplo = true`.
5. **Reseñas y calificaciones** solo con origen verificable o marcadas como semilla. Nunca inventadas.
6. **Accesibilidad** como requisito, no como extra.
7. **Un solo dueño por regla:** el generador en TypeScript; SQL solo para geo y agregados.

---

## 8. Restricciones

- Equipo de dos desarrolladores y cinco meses para Fase 1.
- Cobertura inicial: 5 municipios/destinos de Aguascalientes.
- Presupuesto de infraestructura bajo (VPS + servicios gratuitos).
- Sin cuenta de tiendas ni EAS al momento de este documento.
- Dependencia de Google Maps SDK y de una pasarela para suscripciones.

---

## 9. Fuera de alcance explícito

- Venta de reservas, boletos o paquetes.
- Mensajería privada.
- Versión web pública de consumo (el panel admin es interno).
- Expansión nacional en Fase 1.
- Promesas de cobertura offline total del mapa.
- Datos inventados presentados como reales.
