# Propuestas de cambios al contrato

> Lo que el front necesita y el contrato de la API no tiene. **Cada propuesta abierta vive en su archivo, en [`proposals/`](proposals/)** (`P-NNN-slug.md`), y este archivo es el índice: el estado, lo pendiente con su link, lo adoptado y lo que falta verificar. Cada propuesta se mockea en `src/mocks/` con esa forma exacta (ver [`api-integration.md`](../../ai-guidelines/api-integration.md)) y se le pasa al backend para implementarla. Cuando el backend la implementa y el front la adopta, su archivo se borra (queda en el historial de git), pasa a la tabla de adoptadas y la forma va al snapshot del contrato.

**Actualizado el 2026-12-31** (respuesta del 2026-12-30, [`responses/2026-12-30-backend.md`](responses/2026-12-30-backend.md)): el backend implementó P-074 y P-076 en `dev` y en producción, y la web las adoptó (`specs/backend-answer-1230`). P-074 salió de acá; de P-076 queda lo que hace la app. El smoke contra `dev` (2026-12-31) pasa 23 de 23. La respuesta del front está en [`respuesta-2026-12-30.md`](respuesta-2026-12-30.md). **Antes, el 2026-12-30**: lo que le falta al botón Mensaje del perfil (P-080), y la respuesta de Eugenio: P-066, P-067 y P-069 ya están en el backend; P-026 y P-070 quedan fuera de amigos y familia; el backend hace primero P-074 y P-076, para antes del 04/01, y el resto de P-072 a P-079 después de abrir. Federico decidió que borrar la cuenta borra también las tesis, su track record y sus comentarios (P-076, punto 4). El dominio es `social.asinko.com` y el id de la app, `com.asinko.app`. Los ocho archivos se mandan con `para-backend-2026-12-30.md` (fuera del repo). **Antes, el 2026-12-28**: las tres que piden las tiendas (P-076 a P-078), la versión mínima de la app desde el backend (P-079) y el estado de lo mandado el 2026-12-23 y el 2026-12-25 (P-026, P-066, P-067, P-069, P-070), sin respuesta todavía. **Antes, el 2026-12-23** (respuesta del 2026-12-23, [`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md)): implementó `best` con el intervalo de Wilson (P-014), el slug en CamelCase (P-068) y los widgets de un grupo con sus imágenes (P-028, P-029), y el front las adoptó (`specs/backend-answer-1223`); salieron de acá. La respuesta del front está en [`respuesta-2026-12-23.md`](respuesta-2026-12-23.md). La anterior, del 2026-12-15 ([`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md)): implementó P-060, P-062, P-063, P-064 y P-065, y el front ya las adoptó. P-062 no pedía nada al front; P-063, los headers del límite de pedidos, la adopta `specs/rate-limit-ip` (`README.md § Convenciones`); P-060, P-064 y P-065, `specs/backend-answer-1215`, que también saca `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED` (segunda parte de la respuesta). La respuesta del front está en [`respuesta-2026-12-15.md`](respuesta-2026-12-15.md). La anterior, del 2026-12-10 ([`responses/2026-12-10-backend.md`](responses/2026-12-10-backend.md)): el detalle de cada notificación (P-056, P-057), las preferencias (P-058) y la arquitectura (P-061, con A1–A7) se adoptaron (`specs/backend-answer-1210`) y salieron de acá. Queda:

- **Reservada:** P-059, para los anuncios de AdSense (`specs/adsense`, en pausa).
- **Lo que hace el backend más adelante:** anuncios (P-031, con MVP-208 en el sprint MVP-7, ahora también entre los argumentos de una tesis) e historial de precios (P-046, con el plan pago de Twelve Data). Mockeados.
- **Espera una decisión de producto:** glosario (P-032, en backlog), las marcas por comunidad (P-023), cuánto dura el bloqueo del username de una cuenta borrada (hoy no vence) y el texto de los Términos para "18 años o más" (P-033).
- **Configuración de Supabase, avisa el backend:** la contraseña de 8 o más (P-033) y la recuperación de la contraseña con SMTP propio (P-050).
- **Configuración antes de producción** (2027-01-01): el dominio `asinko.com` en Resend y una key por ambiente para los reportes de bugs de la web (P-082). Sin la key, el build de producción falla.
- **Para publicar la app en las tiendas** (2026-12-27): borrar la cuenta también en Auth (P-076, que retoma el punto 3 de P-036), reportar (P-077) y lo que le falta a bloquear (P-078). Las pide `asinko-mobile` con `specs/account-delete` y `specs/report-block`. Aparte, sin apuro: la versión mínima de la app desde el backend (P-079), que hoy publica la web en `/app-config.json`.
- **Fase 3 del backend:** los logros (P-030). En el front ya se ven, contra mocks. Los widgets (P-028, P-029) los implementó el 2026-12-23.

**Verificado contra el deploy de `dev` el 2026-12-23** (`pnpm api:smoke`): 19 de 19 en verde, con `sort=best` en los comentarios y cada widget de `#Macro` validado con el esquema del editor.

**Antes, el 2026-11-26** (`pnpm api:smoke` contra `https://asinko-app-web.vercel.app`): 15 de 15 en verde, solo lecturas, cada respuesta con el mismo esquema que usa el mock. Suma a lo de antes:

- una tesis del feed con el precio de su activo, las resueltas de su autor y su número (P-041, P-044, P-045, P-047);
- los activos con más tesis (P-040), `GET /assets?symbols=` (P-053) y `GET /communities?sort=members` (P-052);
- el slug viejo `BTC`, que responde la comunidad con su slug nuevo `btc`.

El smoke encontró una diferencia: en la actividad de un perfil, una tesis cualitativa trae `assetSymbol`, `targetPrice` y `targetDirection` en `null`. El front ya lo acepta.

Lo que necesita sesión está en [Por verificar con datos reales](#por-verificar-con-datos-reales).

## Adoptado por el front (sale de este archivo)

| Propuesta                       | Qué hizo el front                                                                                                  | Spec                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------- |
| P-001 menciones                 | Se muestran desde `entities` en posts y comentarios. El feed de lo que menciona algo no se hace (`overview.md`).   | `backend-answer-1013` |
| P-003 precios                   | La página del activo muestra el precio y la variación, "desactualizado" con su fecha, o "Sin datos de mercado".    | `backend-adoption`    |
| P-011 nombre visible            | El perfil se titula con él y se edita en "Editar perfil".                                                         | `profile-presentation` |
| P-012 contenido y comentarios   | La pestaña Posts usa `GET /users/{id}/content`; la pestaña Respuestas, `GET /users/{id}/comments`.               | `backend-adoption`    |
| P-013 imágenes                  | Subida por URL firmada (`POST /uploads/post-image`) e `imageAlt`.                                                  | `backend-answer-1013` |
| P-015 anuncios                  | Sin intercalado propio; el feed ignora los `kind` que no conoce, para cuando lleguen.                             | `backend-answer-1013` |
| P-016 post principal            | La columna "Tus intereses" muestra `topPost`.                                                                      | `backend-adoption`    |
| P-017 "lo seguís"               | Seguir / Siguiendo en cada fila de seguidores, seguidos y miembros, con su nombre visible.                        | `backend-answer-1020` |
| P-018 relacionadas              | Se mandan con `relatedCommunityIds` y se muestran como píldoras bajo el cuerpo; ya no van como menciones al final. | `backend-answer-1020` |
| P-019 a P-021, P-024 el perfil  | Titular, ciudad, links, banner, "Acerca de" de 2000 y la subida de foto y banner, contra el backend.             | `backend-answer-1020` |
| P-022 borradores                | Contra el backend, con sus relacionadas; se publican con `draftId`.                                                | `backend-answer-1020` |
| P-071 founders                  | No hizo falta: el backend ya manda `badges` con `FOUNDER` (respuesta del 23/12 § 5.2). El punto azul lo lee de ahí. | `founder-badge`       |
| P-025 destacados                | La forma de `FeedItem` con `featuredAt`; también se destacan encuestas.                                           | `backend-answer-1020` |
| P-027 dónde publica             | "Participa en" contra el backend (cuenta también las tesis).                                                       | `backend-answer-1020` |
| Catálogo                        | Rutas y menciones con `.` y `/` (`BRK.B`, `XAU/USD`); la comunidad de un activo sale de `linkedCommunity`.       | `backend-answer-1020` |
| P-035 username libre            | Se pregunta mientras se escribe; sin distinguir mayúsculas.                                                        | `backend-answer-1125` |
| P-037 `displayName` al crear   | Registrarse es un solo `POST /users`.                                                                              | `backend-answer-1125` |
| P-038 borradores de tesis       | Contra el backend; se publican con `draftId`.                                                                      | `backend-answer-1125` |
| P-039 argumentos y updates      | `/updates` es `{ items }` (nuestro snapshot estaba mal); 2000 caracteres.                                          | `backend-answer-1125` |
| P-040 activos con más tesis     | La columna del formulario de tesis, contra el backend.                                                             | `backend-answer-1125` |
| P-041, P-044, P-045, P-047      | Logo, precio de hoy, resueltas del autor y número de la tesis; el acierto, "Insuficiente para calcular" bajo 5.   | `backend-answer-1125` |
| P-042 claim y razonamiento      | Opcionales en el formulario; sin claim, la apuesta es el título. Tope de 10 tesis en 24 horas.                    | `backend-answer-1125` |
| P-043 "¿Se cumple?"             | Contra el backend; una tesis cerrada mientras tanto se dice.                                                       | `backend-answer-1125` |
| P-048 límites de un grupo       | Los errores con `error.field` se dicen bajo su campo, al crear y al editar.                                        | `backend-answer-1125` |
| P-049 descripción al crear      | No se reprodujo en `dev` (2026-11-29, `#p049-test-group`): el `POST` con descripción, reglas y sitio guardó los tres, y siguen después del `PATCH` de la foto. |  `backend-answer-1125` |
| P-051 a P-053 "Tus intereses"   | Una página por sección, favoritos del backend, sugeridos por tamaño y precios en un pedido.                       | `backend-answer-1125` |
| P-054 tesis vencida sin precio  | `EXPIRED` se ve "Esperando resultado" y su autor no ve el formulario de actualizaciones; el `409 THESIS_NOT_OPEN` se dice. | `backend-answer-1210` |
| P-056, P-057 qué muestra un aviso | `actor`, `target`, `actors`, `count` y `updatedAt` del backend: ya no se pide el lado de un comentario; el título, solo el de un Thought. Agrupados y los tres tipos nuevos (A2, A5, A6). | `backend-answer-1210` |
| P-058 preferencias              | Contra el backend: las filas son los tipos que manda (6 desde el 2026-12-15); solo "En la app" hasta los mails (fase C).                                         | `backend-answer-1210` |
| P-061 arquitectura              | Aceptada con A1–A7 ([`notifications.md`](notifications.md)). El contador con `ETag` (A3) va en una spec aparte.     | `backend-answer-1210` |
| P-060 miembro en la búsqueda    | "Unirse" en los grupos de los resultados solo si no sos miembro, con el campo obligatorio.                      | `backend-answer-1215` |
| P-062 límites de la búsqueda    | Nada que cambiar en el front.                                                                                      | —                     |
| P-063 límite de pedidos         | `X-Asinko-Front-Key` y `X-Asinko-Client-IP` en cada pedido; `API_FRONT_KEY` obligatoria en producción.             | `rate-limit-ip`       |
| P-064 descripción en la búsqueda | Contra el backend, obligatoria (puede ser `null`).                                                                | `backend-answer-1215` |
| P-065 temas en el idioma        | `GET /interests?locale=`: el nombre del backend reemplaza nuestra traducción por `slug`.                          | `backend-answer-1215` |
| Slugs de activo en minúscula    | Fixtures con `btc`, `brk-b`; menciones y páginas de activo por su símbolo, nunca por el slug.                      | `backend-answer-1125` |
| P-014 `best`                    | El backend lo ordena con el intervalo de Wilson; el front ya mandaba `sort=best`. Su orden por defecto es `top`.   | `backend-answer-1223` |
| P-068 slug en CamelCase         | Crear un grupo sugiere `GroupOne`, con alternativas sin guion; los grupos con guion siguen funcionando.            | `backend-answer-1223` |
| P-028, P-029 widgets            | Contra el backend, con `updatedAt` / `ifUpdatedAt`: si otro moderador guardó antes, el editor lo dice con Recargar. | `backend-answer-1223` |
| P-034 Explore vacío con sesión  | Lo corrigió el backend (era el filtro de idioma); el front no cambia.                                              | —                     |
| P-074 preguntas respondidas     | El paso "Responde 3 preguntas" lee `onboardingAnsweredAt` del backend; con `null` aparece.                  | `backend-answer-1230` |
| P-076 cuenta borrada (web)      | `deleted` en autores, personas y avisos: "Deleted account" sin foto ni link, fuera de las listas, 404 en `/user/del_…`, y `GROUP_OWNERSHIP_RECEIVED` con su preferencia. La pantalla de borrar es de la app. | `backend-answer-1230` |
| P-036 borrar una cuenta         | Implementado en el backend; el front no tiene "Borrar la cuenta" todavía.                                          | —                     |
| P-005 orden del feed            | Descartado por el backend (solo Following y Explore). El front no tenía Hot ni Top: no cambia nada.               | —                     |
| `GET /assets` paginado y huérfanas | Resueltos del lado del backend; el front no los usa todavía.                                                  | —                     |

## Pendientes, en orden de prioridad para el front

| # | Propuesta | Pide | Estado |
| - | --------- | ---- | ------ |
| 1 | [P-026: "Abierto a"](proposals/P-026-abierto-a.md) | web | Fuera de amigos y familia (backend, 2026-12-30). Producto la quiere (PO, 2026-12-24) con los cinco valores, tal como el front la tiene contra mocks. |
| 2 | [P-023: marcas por comunidad](proposals/P-023-marcas-por-comunidad.md) | web | Espera la decisión de producto. La forma es lo que el front ya tiene contra mocks; si cambia, se ajusta el mock. |
| 3 | [P-031: anuncios](proposals/P-031-anuncios.md) | web | Forma aceptada (2026-11-25); el backend los implementa con MVP-208. También `ads` en `GET /theses/{id}/comments`, para cada lado, uno arriba y uno cada 10 argumentos (P-039). |
| 4 | [P-032: glosario](proposals/P-032-glosario.md) | web | En el backlog de producto. Mockeado. |
| 5 | [P-046: historial de precios](proposals/P-046-historial-de-precios.md) | web y app | Lo implementa el backend con el plan pago de Twelve Data. |
| 6 | [P-069: banners a 2400×480](proposals/P-069-banners.md) | web | Implementada en el backend (2026-12-30). Falta verificarla contra `dev`. |
| 7 | [P-070: lista de espera de Season Tokens](proposals/P-070-season-tokens-waitlist.md) | web | Fuera de amigos y familia (backend, 2026-12-30). Mockeada. |
| 8 | [P-072: visto y leído, por separado](proposals/P-072-visto-y-leido.md) | web y app | Resumida el 2026-12-28; el archivo, el 2026-12-30. El backend la hace después de abrir. Entrar a la central apaga el número de la campana sin marcar los avisos como leídos. |
| 9 | [P-067: la descripción de una encuesta](proposals/P-067-descripcion-de-encuesta.md) | web | Implementada en el backend (2026-12-30). Falta habilitar el campo en el formulario, que no la ofrecía hasta que el backend la guardara (`specs/poll-create` PL-05), y verificarla contra `dev`. |
| 10 | [P-066: el largo de una opción de encuesta](proposals/P-066-largo-de-opcion.md) | web | Confirmada por el backend (2026-12-30): ya corta en 120. Solo falta en el contrato. |
| 11 | [P-073: push en el teléfono](proposals/P-073-push-mobile.md) | app | Resumida el 2026-12-28; el archivo, el 2026-12-30. El backend la hace después de abrir. Registrar el token del teléfono, qué lleva cada push y cómo se limpia. |
| 12 | [P-075: cuántos hicieron el cuestionario y a quién se parecen más](proposals/P-075-estadisticas-del-cuestionario.md) | web | Resumida el 2026-12-28; el archivo, el 2026-12-30. El backend la hace después de abrir. Mockeada: `GET /quiz/stats` (`specs/investor-quiz` QZ-22). |
| 13 | [P-076: borrar la cuenta de verdad](proposals/P-076-borrar-la-cuenta.md) | app | **Implementada en el backend (2026-12-30)** y adoptada por la web en lo que lee (`specs/backend-answer-1230`). Queda la app: la pantalla de borrar la cuenta y elegir quién se queda con cada grupo (`newOwners`). |
| 14 | [P-077: reportar](proposals/P-077-reportes.md) | app | Resumida el 2026-12-28; el archivo, el 2026-12-30. El backend la hace después de abrir. `POST /reports`, y quién los revisa en 24 h (Apple 1.2). |
| 15 | [P-078: lo que le falta a bloquear](proposals/P-078-bloqueo-completo.md) | app | Resumida el 2026-12-28; el archivo, el 2026-12-30. El backend la hace después de abrir. La lista de bloqueados, `viewerBlocked` en el perfil y filtrar lo bloqueado en feeds y comentarios (Apple 1.2). |
| 16 | [P-079: la versión mínima de la app, desde el backend](proposals/P-079-version-minima.md) | app | Resumida el 2026-12-28; el archivo, el 2026-12-30. El backend la hace después de abrir. `GET /app-config` con la forma de `/app-config.json`, que hoy publica la web (`specs/versioning`). |
| 17 | [P-080: escribirle a alguien desde su perfil](proposals/P-080-mensajes-desde-el-perfil.md) | web | Nueva (2026-12-30), sin mockear: `GET /conversations?with=` y `viewerIsFollowedBy` en el perfil, para el botón Mensaje (`specs/direct-messages`). El front funciona sin esto. Mandada el 2026-12-31, sin respuesta. |
| 18 | [P-081: buscar entre las personas que sigues](proposals/P-081-buscar-en-a-quien-sigues.md) | web y app | Nueva (2026-12-31), mockeada en la app: `q` en `GET /users/{userId}/following`, para "Nuevo mensaje" desde la bandeja (`asinko-mobile` `specs/message-compose`). El front funciona sin esto. Todavía sin mandar. |

## Pendientes del backend y bugs

| Propuesta | Estado |
| --------- | ------ |
| [P-046: el historial de precios de un activo](proposals/P-046-historial-de-precios.md) | Twelve Data lo da con el plan actual, pero el gratis no permite mostrarlo en público: se implementa con el plan pago, para el lanzamiento. Mockeado. |
| [P-050: configurar Supabase para recuperar la contraseña](proposals/P-050-recuperar-contrasena.md) | Configuración de Supabase Auth (SMTP propio, la plantilla y las Redirect URLs), a cargo de quien lo administra. |
| [P-082: Resend para los reportes de bugs](proposals/P-082-resend-para-reportes.md) | Nueva (2027-01-01), sin mandar. Verificar `asinko.com` en Resend, una key de envío por ambiente en `RESEND_API_KEY` (Vercel, `asinko-frontend`) y el buzón `dev@asinko.com`. **Antes de producción:** sin la key, el build falla. |

## Fase 3 del backend: solo visual en el front

Decisión del 2026-10-21: estas propuestas se implementan en el backend en una fase 3. Hasta entonces, el front las muestra con mocks (desarrollo y CI, `API_MOCKS=missing` o `true`): la forma de su archivo es la que ya usa, y es lo que proponemos.

| Propuesta | Qué se ve en el front | Spec |
| --- | --- | --- |
| [P-030: logros](proposals/P-030-logros.md) | La tarjeta "Logros" en la columna derecha del perfil y la página `/user/{username}/achievements`, con 16 logros en cuatro grupos | `profile-achievements` |

## Por verificar con datos reales

Lo que necesita sesión, contra `dev` con una cuenta de prueba (la lista del backend del 2026-11-25):

- [x] `GET /usernames/{username}` sin distinguir mayúsculas: `maria`, `Maria` y `MARIA` dan ocupado, y el propio en otra capitalización, libre (2026-11-29);
- [x] guardar y publicar un borrador de tesis con `draftId`: se publica y sale de Borradores (2026-11-27);
- [x] publicar una tesis sin claim ni razonamiento: se ve en el perfil, el feed, su página y la actividad (`title: null`) (2026-11-29). La 11ª del día se probó solo contra el mock, para no dejar 11 tesis en `dev`;
- [x] responder, cambiar y quitar "¿Se cumple?": `PUT` y `DELETE /agreement`, con los conteos al recargar (2026-11-29);
- [x] registrarse con nombre visible en un solo `POST /users`: `@signup_check_1130` quedó titulado "Signup Check" (2026-11-30);
- [x] notificaciones con dos cuentas: una mención en un comentario y la actualización de una tesis votada con las flechas llegan a la campana y abren su lugar (2026-12-06; la respuesta a un comentario, el 2026-12-03);
- [x] `following` propio con favoritos primero, `onboarding/suggestions?users=0` (8 grupos) y `GET /assets?symbols=` con los precios de la columna (2026-11-29).
- [x] crear una encuesta en un grupo y en el canal propio: llega a `/poll/{id}`, se ve en el feed del grupo y se puede votar y comentar (`specs/poll-create` T16). En `#p049-test-group` y en el canal de Juan (2026-12-25); la descripción, recién con P-067;
- [x] `GET /polls/{id}/comments` con `?q=` y `?sort=`: los atiende igual que en un post (`commentHandlers("POLL")`). Una búsqueda sin coincidencias da 0 comentarios y `new`/`old` invierten el orden (2026-12-16, sin sesión).

## Formato de una propuesta

Un archivo nuevo, `proposals/P-NNN-slug.md` (el número siguiente al último usado, en todo el historial), y su fila en la tabla de pendientes de arriba:

```
# P-NNN: Título corto

**Pide:** web | app | web y app
**Estado:** propuesta | acordada | implementada (con la fecha)
**Endpoint:** MÉTODO /api/v1/...
**Motivo:** qué vista o flujo del front lo necesita.
**Cambio:** forma exacta (campos nuevos, request, response, errores).
```
