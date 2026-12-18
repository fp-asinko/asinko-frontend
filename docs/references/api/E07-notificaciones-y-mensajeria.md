# API — E07 Notificaciones

> **Se van `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED`, y llega `THESIS_VOTE`** (backend, 2026-12-15 y 2026-12-17: [`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md), segunda parte, y [`responses/2026-12-17-backend.md`](responses/2026-12-17-backend.md)). Está en una rama de la API sin desplegar en `dev`. Cuando se despliegue, `GET /notifications` deja de devolver los dos tipos y sus avisos se borran; las preferencias traen 7 tipos (`THESIS_RESOLVED`, `PRICE_ALERT_TRIGGERED`, `MENTION`, `COMMENT_REPLY`, `NEW_FOLLOWER`, `CONTENT_MILESTONE` y `THESIS_VOTE`, en ese orden), y un `PATCH` con alguno de los dos quitados responde `422 VALIDATION_ERROR`. Las actualizaciones de una tesis siguen; solo dejan de avisar. El front ya no los muestra (`specs/backend-answer-1215`) y muestra `THESIS_VOTE` (`specs/backend-answer-1217`). Este snapshot se reemplaza cuando el backend mande el contrato nuevo; mientras tanto, `THESIS_VOTE` sigue la forma del documento del 17/12 (§ `THESIS_VOTE`).

**Spec:** `product/specs/E07-notificaciones-y-mensajeria.md` · **Schema:** `Notification` (`plan/schema-v1.prisma`)

---

## Recurso `Notification`

```
{
  "id": "uuid",
  "type": "THESIS_UPDATE | THESIS_RESOLVED | PRICE_ALERT_TRIGGERED | MENTION | COMMENT_REPLY",
  "payload": { },      // forma distinta por type, ver tabla abajo
  "readAt": "ISO 8601 | null",
  "createdAt": "ISO 8601"
}
```

Forma de `payload` por `type`:

| `type` | `payload` |
|---|---|
| `THESIS_UPDATE` | `{ "thesisId", "authorUsername" }` |
| `THESIS_RESOLVED` | `{ "thesisId", "state": "CORRECT"\|"INCORRECT"\|"DISPUTED"\|"CANCELLED" }` |
| `PRICE_ALERT_TRIGGERED` | `{ "priceAlertId", "assetSymbol", "triggeredPrice" }` |
| `MENTION` | Desde un post: `{ "contentType": "post", "contentId", "byUsername" }`. Desde un comentario: `{ "contentType": "comment", "contentId", "parentContentType", "parentContentId", "byUsername" }` |
| `COMMENT_REPLY` | `{ "commentId", "parentContentType", "parentContentId", "byUsername" }` |

Al día con `asinko-app` `dev` (`19a4644`, 2026-12-02):

- **Quién lo recibe:** `COMMENT_REPLY`, el autor del comentario respondido; `MENTION`, cada persona mencionada; `THESIS_UPDATE`, quienes votaron la tesis con las flechas (no quienes respondieron "¿Se cumple?", P-057); `THESIS_RESOLVED`, el autor (`CANCELLED` no se envía).
- `parentContentType` es `post`, `poll` o `thesis`. `PRICE_ALERT_TRIGGERED` todavía no se genera.
- **Un `type` desconocido se ignora:** se van a sumar tipos (MVP-213).
- El payload trae ids y un username; el detalle se propone en P-056.

### `THESIS_VOTE` (2026-12-17, sin desplegar)

Avisa al autor cuando su tesis llega a un escalón de votos con las flechas, a favor y en contra sumados: 1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000 y 10000. No cuenta el voto del autor ni el cambio de sentido de un voto. Cada escalón avisa una sola vez; si un voto salta varios, solo el más alto. No se agrupa.

| Campo     | Valor                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------- |
| `payload` | `{ "threshold": 5, "metric": "VOTES", "contentType": "thesis", "contentId": "uuid" }`                    |
| `actor`   | `null`                                                                                                   |
| `target`  | La tesis: `kind: "thesis"`, `title` es el claim y `assetSymbol` el activo (`null` en una cualitativa)    |

Preferencias por defecto: en la app sí, mail sí, push no (como `CONTENT_MILESTONE`). Desde el mismo despliegue, **`CONTENT_MILESTONE` no se genera para tesis**: `contentType` es `post`, `poll` o `comment`. Los de tesis que ya existen siguen en la campana hasta que venzan, y un escalón ya avisado como `CONTENT_MILESTONE` no se repite como `THESIS_VOTE`.

### `GET /api/v1/notifications/{id}`
**Auth:** requerida. Una notificación propia; `403` si es de otra persona. El front no lo usa.

### `GET /api/v1/notifications`
**Auth:** requerida.
**Usuario:** sin comparación — implícitamente filtra por el propio usuario, no hay parámetro de usuario en esta ruta.
Paginado por cursor, más reciente primero.

**Query params:** `unreadOnly?` (boolean)

### `GET /api/v1/notifications/unread-count`
**Auth:** requerida.
**Usuario:** sin comparación — mismo criterio que el listado.

**Respuesta `200`:** `{ "count": "number" }`

### `PUT /api/v1/notifications/{id}/read`
**Auth:** requerida.
**Usuario:** debe ser igual a `Notification.profileId` (el destinatario) **y** `userId` (body) debe coincidir con la sesión.
Idempotente.

**Request body:** `{ "userId": "uuid" }`
**Respuesta `200`:** `Notification` (forma completa, § Recurso `Notification`), con `readAt` seteado.
**Errores:** `403 USER_MISMATCH`

### `PUT /api/v1/notifications/read-all`
**Auth:** requerida.
**Usuario:** sin ownership, `userId` explícito — `userId` (body) debe coincidir con la sesión.
Marca todas como leídas.

**Request body:** `{ "userId": "uuid" }`
**Respuesta `200`:** `{ "updatedCount": "number" }`
**Errores:** `403 USER_MISMATCH`
