# API — E07 Notificaciones

> **Snapshot del 2026-12-23,** tal como lo mandó el backend con su respuesta ([`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md), § 3). Está desplegado en `dev`: sin `THESIS_UPDATE` ni `FOLLOWED_THESIS_RESOLVED`, con `THESIS_VOTE`. El `payload` de `MENTION` en un comentario no trae `parentContentType` ni `parentContentId`; el front arma el link desde `target` (`specs/backend-answer-1223` BA-08).

> **Cambios del 2026-12-30 que este snapshot todavía no tiene** ([`responses/2026-12-30-backend.md`](responses/2026-12-30-backend.md), §§ 1 y 2; en `dev` y en producción):
>
> - **El `actor` de una cuenta borrada** ya no viene `null`: viene con el username `del_…` y `deleted: true`. Lo mismo en `actors`. Las personas vivas traen `deleted: false`.
> - **Tipo nuevo, `GROUP_OWNERSHIP_RECEIVED`:** quien recibe un grupo de alguien que borró su cuenta. `actor` y `target` en `null`; `payload: { communityId, communitySlug, communityName }`. Lleva al grupo.
> - **Las preferencias** (`GET /users/{userId}/notification-preferences`) pasan de 7 a 8 tipos con `GROUP_OWNERSHIP_RECEIVED`.

**Spec:** `product/specs/E07-notificaciones-y-mensajeria.md` · **Schema:** `Notification` (`plan/schema-v1.prisma`) · **Entidades:** `Notification` — ver `api/entities.md`

---

### `GET /api/v1/notifications` — Listar notificaciones
**Auth:** requerida.
**Usuario:** sin comparación — implícitamente filtra por el propio usuario, no hay parámetro de usuario en esta ruta.

**Query string:**
| Nombre | Tipo | Notas |
|---|---|---|
| `unreadOnly` | boolean | opcional |
| `cursor` | string | opcional · paginación |

Paginado por cursor, por última actividad: más reciente primero. Un aviso agrupado que suma otro evento sube (P-061; la agrupación llega con los tipos de MVP-213).

**Respuesta `200`:**
```
{
  "items": [
    {
      "id": "uuid",
      "type": "THESIS_RESOLVED | PRICE_ALERT_TRIGGERED | MENTION | COMMENT_REPLY | NEW_FOLLOWER | CONTENT_MILESTONE | THESIS_VOTE",
      "payload": {},
      "actor": { "username": "string", "displayName": "string | null", "avatarUrl": "string | null" } | null,
      "actors": [ { "username", "displayName", "avatarUrl" } ],
      "count": "number",
      "target": {
        "kind": "post | poll | thesis",
        "id": "uuid",
        "title": "string | null",
        "assetSymbol": "string | null",
        "side": "PRO | CONTRA | null",
        "excerpt": "string | null"
      } | null,
      "readAt": "ISO 8601 | null",
      "createdAt": "ISO 8601",
      "updatedAt": "ISO 8601"
    }
  ],
  "nextCursor": "string | null"
}
```
`payload` tiene forma distinta según `type` — referencias sueltas, sin FK dura:

| `type` | `payload` |
|---|---|
| `THESIS_RESOLVED` | `{ "thesisId", "state": "CORRECT"\|"INCORRECT"\|"DISPUTED"\|"CANCELLED" }` |
| `PRICE_ALERT_TRIGGERED` | `{ "priceAlertId", "assetSymbol", "triggeredPrice" }` |
| `MENTION` | `{ "contentType": "post"\|"thesis"\|"comment", "contentId", "byUsername" }` |
| `COMMENT_REPLY` | `{ "commentId", "parentContentType", "parentContentId", "byUsername" }` |
| `NEW_FOLLOWER` | `{ "followerUsername" }` |
| `CONTENT_MILESTONE` | `{ "threshold", "metric": "UPVOTES"\|"POLL_VOTES", "contentType": "post"\|"poll"\|"comment", "contentId", "commentId"? }` |
| `THESIS_VOTE` | `{ "threshold", "metric": "VOTES", "contentType": "thesis", "contentId" }` |

**Agrupación (A2, 09/12/2026).** Mientras un aviso no se lee, los eventos iguales suman a ese en vez de crear otro: `count` dice cuántos juntó, `actors` trae los últimos tres actores (del más nuevo al más viejo) y `updatedAt` es el último evento. `payload`, `actor` y `target` son los del último. Leído, el próximo evento abre uno nuevo. Para el badge, un aviso agrupado cuenta **uno**. Sin agrupar: `count: 1`, `actors: [actor]` (o `[]`).

| `type` | Se agrupa | Clave |
|---|---|---|
| `COMMENT_REPLY` | sí | el comentario respondido ("3 respuestas a tu comentario") |
| `NEW_FOLLOWER` | sí | el día (UTC). Cada persona avisa una sola vez para siempre, aunque deje de seguir y vuelva, así que `count` es de personas |
| los demás | no | — |

**Hitos (`CONTENT_MILESTONE`).** Al autor, cuando su post o comentario llega a un escalón de votos positivos, o su encuesta a uno de votos: 1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000. El voto del propio autor no cuenta. Uno por escalón para siempre: si baja y vuelve a subir, no se repite. Si un voto salta varios escalones, se avisa el más alto. Sin `actor`.

**Escalones de una tesis (`THESIS_VOTE`).** Lo mismo para las tesis, que no dan `CONTENT_MILESTONE`: al autor, cuando su tesis llega a un escalón de votos con las flechas, **a favor y en contra sumados**, con la misma escalera. El voto del autor no cuenta y cambiar el sentido de un voto no suma uno nuevo. Sin `actor`.

**Retención (A4).** Leídos, se borran a los 90 días de leídos; sin leer, al año de su último evento. Borrar la cuenta borra sus avisos y sus preferencias.

**`actor` y `target` (P-056, 09/12/2026).** Se leen al servir, no se copian al crear: un contenido editado se ve como está.

- `actor`: quién lo causó. `null` en los del sistema (`THESIS_RESOLVED`, alertas) y si su cuenta está borrada.
- `target`: el post, la encuesta o la tesis donde pasó. `title` es el título del post, la pregunta de la encuesta o el claim de la tesis (`null` si no tiene); `assetSymbol`, el activo de la tesis. Si el aviso es sobre un comentario (`COMMENT_REPLY`, `MENTION` en un comentario), `side` es su lado en una tesis y `excerpt` el comienzo del comentario sin Markdown (hasta ~140 caracteres, cortado en una palabra con "…"). `null` si el contenido o el comentario se borró.

| `type` | `actor` | `target` |
|---|---|---|
| `THESIS_RESOLVED` | `null` | la tesis |
| `MENTION` | quien mencionó | el contenido, o el comentario (con `side` y `excerpt`) |
| `COMMENT_REPLY` | quien respondió | la respuesta (con `side` y `excerpt`) |
| `NEW_FOLLOWER` | quien te sigue | `null` (lleva al perfil de `actor`) |
| `CONTENT_MILESTONE` | `null` | el contenido, o el comentario (con `side` y `excerpt`) |
| `THESIS_VOTE` | `null` | la tesis |

**Quién recibe cada aviso.** Nunca quien lo causó, ni una cuenta borrada, ni alguien con un bloqueo en cualquier dirección con quien lo causó; tampoco quien apagó ese tipo con `inApp: false` en sus preferencias (ver abajo).

**Errores:** ninguno.

---

### `GET /api/v1/notifications/unread-count` — Contador de no leídas
**Auth:** requerida.
**Usuario:** sin comparación — mismo criterio que el listado.

**Respuesta `200`:**
```
{
  "count": "number"
}
```

Cuenta avisos, no eventos: uno agrupado cuenta 1.

**ETag (P-061, 09/12/2026):** la respuesta trae `ETag` y `Cache-Control: private, no-cache`. Con `If-None-Match` igual al último `ETag`, responde **`304`** sin cuerpo: el número no cambió.

**Errores:** ninguno.

---

### `GET /api/v1/notifications/{id}` — Obtener una notificación
**Auth:** requerida.
**Usuario:** debe ser igual a `Notification.profileId` — comparado contra la sesión, mismo criterio que el `PUT .../read` existente.

**Params:**
| Nombre | Ubicación | Tipo | Notas |
|---|---|---|---|
| `id` | path | uuid | requerido |

**Respuesta `200`:**
```
{
  "id": "uuid",
  "type": "THESIS_RESOLVED | PRICE_ALERT_TRIGGERED | MENTION | COMMENT_REPLY | NEW_FOLLOWER | CONTENT_MILESTONE | THESIS_VOTE",
  "payload": {},
  "actor": { … } | null,
  "target": { … } | null,
  "readAt": "ISO 8601 | null",
  "createdAt": "ISO 8601"
}
```
`actor` y `target`, como en el listado. `payload` tiene forma distinta según `type` — referencias sueltas, sin FK dura:

| `type` | `payload` |
|---|---|
| `THESIS_RESOLVED` | `{ "thesisId", "state": "CORRECT"\|"INCORRECT"\|"DISPUTED"\|"CANCELLED" }` |
| `PRICE_ALERT_TRIGGERED` | `{ "priceAlertId", "assetSymbol", "triggeredPrice" }` |
| `MENTION` | `{ "contentType": "post"\|"thesis"\|"comment", "contentId", "byUsername" }` |
| `COMMENT_REPLY` | `{ "commentId", "parentContentType", "parentContentId", "byUsername" }` |

**Errores:**
| Código | Motivo |
|---|---|
| `403` | `{id}` no coincide con `Notification.profileId` |
| `404` | `{id}` no existe |

---

### `PUT /api/v1/notifications/{id}/read` — Marcar una notificación como leída
**Auth:** requerida.
**Usuario:** debe ser igual a `Notification.profileId` (el destinatario) **y** `userId` (body) debe coincidir con la sesión.

**Params:**
| Nombre | Ubicación | Tipo | Notas |
|---|---|---|---|
| `id` | path | uuid | requerido |
| `userId` | body | uuid | requerido |

Idempotente.

**Respuesta `200`:**
```
{
  "id": "uuid",
  "type": "THESIS_RESOLVED | PRICE_ALERT_TRIGGERED | MENTION | COMMENT_REPLY | NEW_FOLLOWER | CONTENT_MILESTONE | THESIS_VOTE",
  "payload": {},
  "actor": { … } | null,
  "target": { … } | null,
  "readAt": "ISO 8601",
  "createdAt": "ISO 8601"
}
```
`readAt` viene seteado. `actor` y `target`, como en el listado.

**Errores:**
| Código | Motivo |
|---|---|
| `403 USER_MISMATCH` | `userId` no coincide con la sesión, o `{id}` no pertenece a `Notification.profileId` |

---

### `PUT /api/v1/notifications/read-all` — Marcar todas como leídas
**Auth:** requerida.
**Usuario:** sin ownership — `userId` (body) debe coincidir con la sesión.

**Params:**
| Nombre | Ubicación | Tipo | Notas |
|---|---|---|---|
| `userId` | body | uuid | requerido |

**Respuesta `200`:**
```
{
  "updatedCount": "number"
}
```

**Errores:**
| Código | Motivo |
|---|---|
| `403 USER_MISMATCH` | `userId` no coincide con la sesión |

---


### `GET /api/v1/users/{userId}/notification-preferences` — Preferencias de notificaciones
**Auth:** requerida.
**Usuario:** `{userId}` debe coincidir con la sesión.

P-058 / MVP-211 (09/12/2026). Siempre trae todos los tipos. Un tipo que nunca se tocó vuelve con sus valores por defecto:

| `type` | `inApp` | `email` | `push` |
|---|---|---|---|
| `COMMENT_REPLY`, `MENTION`, `THESIS_RESOLVED`, `PRICE_ALERT_TRIGGERED` | sí | sí | sí |
| `NEW_FOLLOWER`, `CONTENT_MILESTONE`, `THESIS_VOTE` | sí | sí | no |

`push` se guarda desde ya; se usa cuando llegue el push de mobile (MVP-262).

**Respuesta `200`:**
```
{
  "preferences": [
    { "type": "THESIS_RESOLVED", "inApp": true, "email": true, "push": true },
    …
  ]
}
```

**Errores:**
| Código | Motivo |
|---|---|
| `403 USER_MISMATCH` | `{userId}` no es la sesión |

---

### `PATCH /api/v1/users/{userId}/notification-preferences` — Cambiar una preferencia
**Auth:** requerida.
**Usuario:** `{userId}` debe coincidir con la sesión.

**Body:** `{ "type": "MENTION", "inApp": false }` — un tipo por pedido; `inApp`, `email`, `push` o varios. El canal que no viene conserva su valor.

Con `inApp: false`, el aviso de ese tipo **no se crea**. Con `email: false`, no se manda el mail (MVP-147, todavía sin mails).

**Respuesta `200`:** la lista completa, ya guardada, con la forma del `GET`.

**Errores:**
| Código | Motivo |
|---|---|
| `403 USER_MISMATCH` | `{userId}` no es la sesión |
| `422 VALIDATION_ERROR` | `type` no existe, no trae ningún canal, o un canal no es booleano |

---

### `GET /api/v1/conversations` — Bandeja de mensajes directos
**Auth:** requerida.
**Usuario:** sesión.

**Query string:**
| Nombre | Tipo | Notas |
|---|---|---|
| `cursor` | string | opcional |

**Respuesta `200`:**
```
{
  "items": [
    {
      "id": "uuid",
      "otherUser": { "id": "uuid", "username": "string", "displayName": "string | null", "avatarUrl": "string | null", "deleted": "boolean" },
      "requestState": "SENT | RECEIVED | null",
      "lastMessage": { "id": "uuid", "conversationId": "uuid", "senderId": "uuid", "body": "string", "createdAt": "ISO 8601" } | null,
      "unreadCount": "number",
      "isMutualFollow": "boolean",
      "lastMessageAt": "ISO 8601 | null",
      "createdAt": "ISO 8601"
    }
  ],
  "nextCursor": "string | null"
}
```
Solo conversaciones con al menos un mensaje, la más reciente primero, de a 20. Incluye los pedidos de mensaje que mandó la sesión (`requestState: "SENT"`), pero no los que recibió: esos están en `GET /api/v1/conversations/requests`.

**Errores:**
| Código | Motivo |
|---|---|
| `401 UNAUTHENTICATED` | sin sesión |

---

### `POST /api/v1/conversations` — Abrir la conversación con alguien
**Auth:** requerida.
**Usuario:** `userId` en el body.

**Body:** `{ "userId": "uuid", "targetUserId": "uuid" }`

**Respuesta `201`** (creada) **o `200`** (ya existía): la conversación, con la misma forma que cada ítem de `GET /api/v1/conversations`. Si `targetUserId` no sigue a la sesión, nace como pedido de mensaje (`requestState: "SENT"`).

**Errores:**
| Código | Motivo |
|---|---|
| `403 USER_MISMATCH` | `userId` no coincide con la sesión |
| `403 BLOCKED` | hay un bloqueo en cualquier sentido |
| `403 NOT_FOLLOWING` | la sesión no sigue a `targetUserId` |
| `404 NOT_FOUND` | `targetUserId` no existe o la cuenta está borrada |
| `422 CANNOT_MESSAGE_SELF` | `targetUserId` es uno mismo |

---

### `GET /api/v1/conversations/unread-count` — No leídos de la bandeja
**Auth:** requerida.
**Usuario:** sesión.

**Respuesta `200`:** `{ "conversations": "number", "messages": "number", "requests": "number" }`

`requests`: pedidos de mensaje recibidos que esperan respuesta. Sus mensajes no cuentan en `conversations` ni en `messages`.

**ETag (A3, 09/12/2026):** como `GET /notifications/unread-count`: `ETag` y `Cache-Control: private, no-cache`; con `If-None-Match` igual, `304` sin cuerpo. Pensado para consultarlo seguido (cada 5–10 s con una conversación abierta, cada 60 s si no).

---

### `GET /api/v1/conversations/requests` — Pedidos de mensaje recibidos
**Auth:** requerida.
**Usuario:** sesión.

**Query string:**
| Nombre | Tipo | Notas |
|---|---|---|
| `cursor` | string | opcional |

**Respuesta `200`:** misma forma que `GET /api/v1/conversations`, con `requestState: "RECEIVED"` en cada ítem. `lastMessage` es la vista previa del pedido.

Pendientes, el más reciente primero, de a 20. No incluye los de alguien con un bloqueo en cualquier sentido.

---

### `POST /api/v1/conversations/{id}/accept` — Aceptar un pedido de mensaje
**Auth:** requerida.
**Usuario:** quien recibió el pedido. Body opcional `{ "userId": "uuid" }`.

**Respuesta `200`:** la conversación, ya con `requestState: null`. Quien acepta pasa a seguir a quien escribió.

**Errores:**
| Código | Motivo |
|---|---|
| `403 BLOCKED` | hay un bloqueo en cualquier sentido |
| `404 NOT_FOUND` | no es un pedido pendiente recibido por la sesión |

---

### `POST /api/v1/conversations/{id}/decline` — Rechazar un pedido de mensaje
**Auth:** requerida.
**Usuario:** quien recibió el pedido. Body opcional `{ "userId": "uuid" }`.

**Respuesta `204`.** El pedido desaparece para la sesión; a quien escribió no se le avisa.

**Errores:**
| Código | Motivo |
|---|---|
| `404 NOT_FOUND` | no es un pedido pendiente recibido por la sesión |

---

### `GET /api/v1/conversations/{id}` — Una conversación
**Auth:** requerida.
**Usuario:** participante.

**Respuesta `200`:** la conversación, con la misma forma que cada ítem de `GET /api/v1/conversations`.

**Errores:**
| Código | Motivo |
|---|---|
| `404 NOT_FOUND` | no existe, no es de la sesión, o es un pedido que la sesión rechazó |

---

### `GET /api/v1/conversations/{id}/messages` — Mensajes de una conversación
**Auth:** requerida.
**Usuario:** participante.

**Query string:**
| Nombre | Tipo | Notas |
|---|---|---|
| `cursor` | string | opcional |

**Respuesta `200`:**
```
{
  "items": [ { "id": "uuid", "conversationId": "uuid", "senderId": "uuid", "body": "string", "createdAt": "ISO 8601" } ],
  "nextCursor": "string | null"
}
```
Del más nuevo al más viejo, de a 50.

**Errores:**
| Código | Motivo |
|---|---|
| `404 NOT_FOUND` | no existe, no es de la sesión, o es un pedido que la sesión rechazó |

---

### `POST /api/v1/conversations/{id}/messages` — Enviar un mensaje
**Auth:** requerida.
**Usuario:** `userId` en el body.

**Body:** `{ "userId": "uuid", "body": "string" }` (1 a 2000 caracteres; texto y links, sin imágenes)

**Respuesta `201`:** `{ "id": "uuid", "conversationId": "uuid", "senderId": "uuid", "body": "string", "createdAt": "ISO 8601" }`

**Errores:**
| Código | Motivo |
|---|---|
| `403 BLOCKED` | hay un bloqueo en cualquier sentido |
| `403 RECIPIENT_UNAVAILABLE` | la otra cuenta fue borrada |
| `403 NOT_FOLLOWING` | la sesión no sigue a la otra persona |
| `403 REQUEST_PENDING` | es un pedido que todavía no fue aceptado y ya lleva su mensaje (pendiente o rechazado: no se distingue) |
| `404 NOT_FOUND` | la conversación no existe o no es de la sesión |
| `422 VALIDATION_ERROR` | `body` vacío o de más de 2000 caracteres |
| `429 RATE_LIMITED` | más de 30 mensajes en el último minuto |

---

### `POST /api/v1/conversations/{id}/read` — Marcar la conversación como leída
**Auth:** requerida.
**Usuario:** participante.

**Respuesta `204`.**

**Errores:**
| Código | Motivo |
|---|---|
| `404 NOT_FOUND` | no existe, no es de la sesión, o es un pedido que la sesión rechazó |

