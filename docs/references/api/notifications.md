# Notificaciones: tipos y arquitectura

> **2026-12-23:** los tipos de hoy son los del [`E07`](E07-notificaciones-y-mensajeria.md) que mandó el backend ese día, ya en `dev` ([`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md), § 3): `THESIS_RESOLVED`, `PRICE_ALERT_TRIGGERED`, `MENTION`, `COMMENT_REPLY`, `NEW_FOLLOWER`, `CONTENT_MILESTONE` y `THESIS_VOTE`. `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED` se sacaron el 2026-12-15, y `THESIS_CANCELLED`, `REPORT_RESOLVED` y `POLL_CLOSED` quedaron descartados ([`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md), segunda parte).
>
> **2026-12-17:** el backend sumó `THESIS_VOTE`, los escalones de votos de una tesis, y `CONTENT_MILESTONE` dejó de generarse para tesis ([`responses/2026-12-17-backend.md`](responses/2026-12-17-backend.md); forma en [`E07`](E07-notificaciones-y-mensajeria.md)). El front lo adoptó en `specs/backend-answer-1217`.

> **Aceptada el 2026-12-10, con A1–A7:** ver [`responses/2026-12-10-backend.md`](responses/2026-12-10-backend.md). El front la adoptó en `specs/backend-answer-1210`; el contador con `ETag` (A3) va en una spec aparte.

> Propuesta del front para el backend (P-061 en [`proposals.md`](proposals.md)), 2026-12-07. Junta en un lugar los tipos de aviso que existen y los que vienen, y propone cómo se crean y cómo llegan a cada cliente (web, mobile, email). **No reemplaza al contrato:** la forma de cada endpoint sigue en [`E07`](E07-notificaciones-y-mensajeria.md), P-056, P-057 y P-058.
>
> Revisado contra `asinko-app` `origin/dev` `28d2c47` y las historias de Jira MVP-146, MVP-147, MVP-211, MVP-213, MVP-262 y MVP-350.

## 1. Cómo está hoy

| Pieza                | Hoy                                                                                                                                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Modelo**           | Tabla `notifications`: `profileId`, `type`, `payload` (JSON libre por tipo), `readAt`, `createdAt`.                                                                                                                                                                       |
| **Quién las crea**   | Cada productor escribe la fila por su cuenta: `notifyCommentReply` y `notifyMentions` (`lib/api/notifications.ts`), la ruta de actualizaciones de tesis (`createMany` directo) y el worker al resolver una tesis (`resolveThesis.mjs`). Las exclusiones (uno mismo, cuentas borradas, bloqueos) están en algunos productores y no en otros: `THESIS_UPDATE` no las aplica. |
| **Cómo se leen**     | REST: `GET /notifications`, `GET /notifications/unread-count`, `PUT /{id}/read` y `PUT /read-all`.                                                                                                                                                                       |
| **Cómo llegan**      | Solo dentro de la app. La web pide el número al cambiar de página y al volver a la pestaña, como mucho una vez por minuto (`specs/notifications-center` Q3). Sin tiempo real, sin push y sin email.                                                                      |
| **Dónde corre**      | La API en Vercel (funciones serverless: no mantienen conexiones abiertas). El worker en una VM (GCP en dev, AWS en prod): un proceso que sí puede correr siempre.                                                                                                        |
| **Regla del front**  | El navegador nunca llama a la API ni a Supabase: todo pasa por el servidor de Next, con la sesión en una cookie `HttpOnly` (`security.md`). El navegador no tiene un token.                                                                                               |

## 2. Catálogo de tipos

Una fila por tipo. **Grupo** es la sección de las preferencias (`specs/notification-settings`). **Agrupa** dice si varios avisos iguales se juntan en uno mientras no se leen (ver § 3.3).

### Los que existen

| `type`                  | Cuándo                                                       | Quién lo recibe                                                                   | Lo crea           | Agrupa                              | Lleva a                         | Grupo     |
| ----------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------- | ----------------- | ----------------------------------- | ------------------------------- | --------- |
| `COMMENT_REPLY`         | Alguien responde tu comentario                               | El autor del comentario respondido                                                | La API            | Sí, por comentario ("3 respuestas") | El comentario, en su post/tesis | Actividad |
| `MENTION`               | Alguien te menciona con `@` en un post, tesis o comentario   | Cada persona mencionada (una vez por contenido, también al editar)                | La API            | No                                  | El contenido o el comentario    | Actividad |
| `THESIS_RESOLVED`       | El worker resuelve una tesis (acertada, errada o disputada)  | Su autor                                                                          | El worker         | No                                  | La tesis                        | Tesis     |
| `PRICE_ALERT_TRIGGERED` | Un precio cruza la alerta que creaste                        | Quien creó la alerta                                                              | El worker (MVP-151, todavía no) | No                                  | La página del activo            | Mercado   |
| `NEW_FOLLOWER`       | Alguien empieza a seguir tu canal personal. Dejar de seguir y volver no lo repite         | El dueño del canal           | La API  | Sí, por día ("ana y 4 más te siguen")     | El perfil del seguidor  | Actividad |
| `CONTENT_MILESTONE`  | Tu post o comentario llega a N votos positivos, o tu encuesta a N votos. Uno por escalón (1, 5, 10, 25… 10000) | El autor                     | La API  | No: uno por escalón                        | El contenido            | Actividad |
| `THESIS_VOTE`        | Tu tesis llega a N votos con las flechas, a favor y en contra sumados (1, 5, 10, 25… 10000). Uno por escalón (2026-12-17) | El autor                     | La API  | No: uno por escalón                       | La tesis                | Tesis     |

### Los que vienen (MVP-213, decisión de producto del 2026-10-23)

`DIRECT_MESSAGE` llega con los mails (MVP-147), junto con el interruptor `MESSAGE_REQUEST` (2026-12-23).

| `type` propuesto     | Cuándo                                                                                    | Quién lo recibe              | Lo crea | Agrupa                                    | Lleva a                 | Grupo     |
| -------------------- | ----------------------------------------------------------------------------------------- | ---------------------------- | ------- | ----------------------------------------- | ----------------------- | --------- |
| `DIRECT_MESSAGE`     | Te llega un mensaje directo                                                               | El destinatario              | La API  | Sí, por conversación mientras no se lea   | La conversación         | Mensajes  |

### Candidatos (sin decidir, para no olvidarlos)

| `type` posible       | De dónde sale                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `THESIS_VOTE_OPEN`   | `specs/thesis-resolution-vote` (en pausa): una tesis vencida abre la votación de la comunidad. ¿Se avisa a quienes la votaron o respondieron? |
| `THESIS_RESOLVED` a quienes la votaron | El mismo spec lo dejó fuera de alcance: hoy solo le llega al autor.                                    |
| Moderación           | Un post tuyo fue sacado de un grupo, o te nombraron moderador. Sin spec.                                       |

**Para todos los tipos, nuevos y viejos:**

- Un `type` que el cliente no conoce se ignora (el front ya lo hace): sumar un tipo nunca rompe a nadie.
- Cada tipo nuevo documenta su `payload` en E07, su `actor` y su `target` (P-056), su email (MVP-147) y su fila en las preferencias (P-058).
- Las mismas exclusiones para todos: uno mismo, cuentas borradas y bloqueos en cualquier dirección.

## 3. Arquitectura propuesta

### 3.1 Un solo punto de entrada para crear avisos

Hoy cada productor escribe en la tabla a su manera, y por eso `THESIS_UPDATE` no aplica las exclusiones que sí aplica `COMMENT_REPLY`. Proponemos una función única, `notify(tx, { type, recipients, actorId, target, payload })`, que use la API y el worker por igual y haga, en este orden:

1. **Exclusiones:** saca al propio actor, las cuentas borradas y los bloqueos.
2. **Preferencias (P-058):** con `inApp: false` para ese tipo, el aviso no se crea (decisión de MVP-211).
3. **Agrupación:** si hay un aviso igual sin leer con la misma `groupKey`, lo actualiza en vez de crear otro (§ 3.3).
4. **Entregas:** por cada canal externo activo (email, push), deja una fila en una cola (§ 3.4).

Todo dentro de la misma transacción que la acción que lo origina: si la respuesta no se guarda, el aviso tampoco.

### 3.2 Modelo

Cambios a `notifications`, todos compatibles con lo que hay:

| Campo                       | Para qué                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `actorId` (nullable)        | Quién lo causó: la foto y el nombre en la fila sin pedirlos aparte (P-056). Null en los del sistema (`THESIS_RESOLVED`, alertas). |
| `targetType`, `targetId`    | Sobre qué: post, tesis, encuesta, comentario, perfil, conversación o activo. El link y el título salen de acá (P-056). |
| `groupKey` (nullable)       | La clave de agrupación, por ejemplo `COMMENT_REPLY:<commentId>`. Índice único parcial sobre `(profileId, groupKey)` donde `readAt` es null. |
| `count`, `lastActorIds`     | Cuántos avisos juntó y los últimos dos o tres actores ("ana, juan y 3 más").                                  |
| `updatedAt`                 | Un aviso agrupado sube al principio de la lista cuando suma otro.                                             |

`payload` sigue existiendo para lo propio de cada tipo (el estado de una tesis resuelta, el precio de una alerta).

### 3.3 Agrupación

Sin agrupar, un post con 40 respuestas genera 40 filas y 40 mails, y el contador se vuelve ruido. La regla: mientras el aviso agrupado no se lee, cada evento nuevo suma 1 a `count`, actualiza `lastActorIds` y `updatedAt`, y no crea fila. Una vez leído, el próximo evento abre un aviso nuevo. Cada tipo decide su `groupKey`, que puede ser null si no agrupa (ver la columna **Agrupa** del § 2).

### 3.4 Entregas fuera de la app: una cola que procesa el worker

Email (MVP-147), push web y push mobile no se mandan dentro de la request: si el proveedor falla, la acción del usuario no tiene que fallar. Proponemos una tabla `notification_deliveries` (`notificationId`, `channel`, `status`, `attempts`, `sentAt`, `error`) que `notify()` llena en la misma transacción (el patrón *outbox*), y un job del worker que:

- las toma en orden, con reintentos y espera creciente entre intentos;
- vuelve a mirar las preferencias justo antes de mandar (la persona pudo apagar el canal mientras tanto);
- manda un aviso agrupado una sola vez, o espera unos minutos a que se junten, para no mandar un mail por cada respuesta (es el "inmediato o resumen" de MVP-147);
- nunca manda a cuentas borradas ni a emails sin verificar.

El worker ya corre como proceso permanente en una VM: no hace falta infraestructura nueva para esto.

## 4. ¿Seguimos con REST o pasamos a otro sistema?

La pregunta tiene dos partes que conviene separar:

- **Leer y gestionar los avisos** (la lista, marcar leídos, las preferencias): REST sigue siendo lo correcto. Es lo que ya hay, encaja con que el navegador no hable con la API y lo usan igual la web y mobile.
- **Enterarse de que llegó uno nuevo:** acá están las alternativas.

| Opción                        | Cómo sería en Asinko                                                                                                                                                                            | A favor                                                                       | En contra                                                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Polling REST** (lo de hoy)  | El número se pide al navegar y al volver a la pestaña. Se puede sumar un pedido cada 60 s solo con la pestaña visible, y `ETag` / `304` para que no traiga nada si no cambió                       | Cero infraestructura nueva. Funciona igual en web y mobile. Respeta la regla del navegador | Llega con hasta un minuto de demora. Un pedido por minuto por pestaña abierta                                                                                                                   |
| **SSE** (Server-Sent Events)  | Un endpoint que deja la conexión abierta y empuja "llegó uno". Tendría que vivir en un proceso permanente (el worker o un servicio nuevo), con el servidor de Next como intermediario              | Casi instantáneo. Más simple que WebSocket (una sola dirección)               | Vercel no sostiene conexiones largas: hace falta otro servicio expuesto, con su autenticación. El intermediario de Next también tendría que mantenerla abierta                                     |
| **WebSocket**                 | Igual que SSE, en dos direcciones                                                                                                                                                                | Sirve también para chat y lives                                               | Lo mismo que SSE, más complejo. Para avisos no hace falta ir y volver                                                                                                                             |
| **Supabase Realtime**         | El cliente se suscribe a los cambios de `notifications` de su usuario, protegido con RLS                                                                                                          | Ya está en el stack. Sin servidor propio                                     | El navegador tendría que hablar con Supabase y tener un token: rompe la regla de `security.md`. Hoy la sesión es una cookie `HttpOnly` y el navegador no ve el token                             |
| **Push web** (Web Push, VAPID) | Un service worker en la web y un endpoint para registrar la suscripción. El worker manda el push desde la cola (§ 3.4)                                                                          | Llega con la pestaña cerrada. Es estándar                                     | Hay que pedir permiso. Un service worker nuevo en el front (cuidado con el presupuesto de JS y la CSP)                                                                                           |
| **Push mobile** (Expo / APNs / FCM) | La app registra su token del dispositivo con un endpoint nuevo, y el worker manda desde la cola                                                                                              | Es lo que se espera en un teléfono (MVP-262)                                  | Endpoints de tokens, uno por dispositivo, y limpiar los que vencen                                                                                                                               |

### Recomendación del front

1. **Ahora (MVP):** seguir con REST y polling. Sumar `ETag` a `GET /notifications/unread-count`, y del lado del front un pedido cada 60 s con la pestaña visible. Es barato y alcanza para una campana.
2. **Antes de los tipos nuevos (MVP-213):** el `notify()` único y los campos de § 3.2. Es lo que más ordena: exclusiones iguales para todos, preferencias, agrupación y la base para los mails.
3. **Con los mails (MVP-147):** la cola de entregas del § 3.4, procesada por el worker.
4. **Push mobile y web:** salen de la misma cola, como dos canales más. Primero mobile (MVP-262), porque ahí es donde más se nota. La forma, en [P-073](proposals/P-073-push-mobile.md).
5. **Tiempo real en la página:** solo si llegan los lives (fase 3), porque esos sí lo necesitan. Ahí conviene decidir un único canal para lives y avisos (probablemente SSE desde un servicio propio), y no armar uno solo para la campana.

## 5. Preguntas para backend y producto

| #   | Pregunta                                                                                                     | Propuesta del front                                                         |
| --- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| A1  | ¿Se hace el `notify()` único antes de sumar los tipos de MVP-213?                                            | Sí: si no, cada tipo nuevo repite las exclusiones a su manera                 |
| A2  | ¿Qué tipos agrupan, y por qué clave?                                                                        | La columna **Agrupa** del § 2                                               |
| A3  | ¿Polling con `ETag` alcanza para el MVP?                                                                     | Sí; el tiempo real, con los lives                                           |
| A4  | ¿Cuánto tiempo se guardan los avisos?                                                                       | 90 días los leídos; los sin leer, sin vencimiento                            |
| A5  | Nombres de los tipos nuevos (`NEW_FOLLOWER`, `CONTENT_MILESTONE`, `DIRECT_MESSAGE`) y los umbrales de los hitos | Los de este documento; umbrales 10, 50 y 100 votos positivos                |
| A6  | ¿`THESIS_RESOLVED` también a quienes votaron o respondieron la tesis?                                        | Sí, en otro grupo de las preferencias, para que el autor no lo confunda con el suyo |
| A7  | Push: ¿qué tipos van por push por defecto?                                                                  | Respuestas, menciones, mensajes y tu tesis resuelta; los hitos y los seguidores, no |
