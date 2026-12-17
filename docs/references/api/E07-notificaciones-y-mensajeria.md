# API — E07 Notificaciones

> **Se van `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED`** (decisión del backend del 2026-12-15, segunda parte de [`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md)). Cuando se despliegue, `GET /notifications` deja de devolverlos, las preferencias traen 6 tipos y un `PATCH` con alguno de los dos responde `422 VALIDATION_ERROR`. Las actualizaciones de una tesis siguen; solo dejan de avisar. El front ya no los muestra (`specs/backend-answer-1215`). Este snapshot se reemplaza cuando el backend mande el contrato nuevo.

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
