# API — E05 Interacción social

**Spec:** `product/specs/E05-interaccion-social.md` · **Schema:** `Comment`, `Vote` (`plan/schema-v1.prisma`)

> **Cambio del 2026-12-23 que este snapshot todavía no tiene** ([`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md), § 1; ya en `dev`): `sort=best` ordena los comentarios por el límite inferior del intervalo de Wilson al 95 % (P-014), en cada nivel del árbol. Sin votos vale 0; a igual valor, más `score` y después el más nuevo. **El orden por defecto sigue siendo `top`,** y un valor desconocido también cae en `top`. La respuesta no cambia.

---

## Upvote / downvote

Aplica a `post`, `thesis` y `comment`.

### `PUT /api/v1/{postId|thesisId|commentId}/vote`
En la práctica, tres rutas con la misma forma:
- `PUT /api/v1/posts/{id}/vote`
- `PUT /api/v1/theses/{id}/vote`
- `PUT /api/v1/comments/{id}/vote`

**Auth:** requerida.
**Usuario:** sin ownership, `userId` explícito — `userId` (body) debe coincidir con la sesión.

**Request body:** `{ "userId": "uuid", "value": 1 | -1 }`
**Respuesta `200`:** `{ "score": "number", "viewerVote": 1 | -1 }`
**Errores:** `403 USER_MISMATCH`.

### `DELETE /api/v1/{posts|theses|comments}/{id}/vote`
**Auth:** requerida.
**Usuario:** sin ownership, `userId` explícito (query param) — mismo criterio que el `PUT`.

**Respuesta:** `204 No Content` — sin body.
**Errores:** `403 USER_MISMATCH`.

---

## Comentarios

### Recurso `Comment`

```
{
  "id": "uuid",
  "author": { "id", "username", "avatarUrl", "accuracyRate" },
  "body": "string",
  "parentCommentId": "uuid | null",
  "side": "PRO | CONTRA | null",   // solo si cuelga de una Thesis
  "score": "number",
  "viewerVote": "1 | -1 | null",
  "replyCount": "number",
  "editedAt": "ISO 8601 | null",
  "deleted": "boolean",
  "createdAt": "ISO 8601"
}
```

### `GET /api/v1/{posts|theses|polls}/{id}/comments`
**Público.** Acepta `?side=PRO|CONTRA` para Thesis, para traer un solo sub-thread.

**Forma de respuesta:** `{ "items": Comment[] }` donde cada `Comment` trae sus `replies` anidados inline.

**`?limit=N&replies=false`** (P-007, dev, 3cfff41): `limit` acota los comentarios de primer nivel (entero positivo, techo 20; un valor inválido se ignora). Solo el literal `replies=false` trae únicamente el primer nivel: cada comentario con `replies: []` (nunca ausente) y `replyCount` igual. Sin parámetros, el árbol completo. Un comentario borrado trae `body: ""` (P-008).

### `POST /api/v1/{posts|theses|polls}/{id}/comments` — Crear comentario
**Auth:** requerida.
**Usuario:** sin ownership, `userId` explícito — `userId` (body) debe coincidir con la sesión.

**Request body:** `userId`, `body`, `parentCommentId?`, `side?` (obligatorio si el contenido padre es una Thesis)
**Respuesta `201`:** el `Comment` creado, **sin la clave `replies`** (dev, `serializeOne`; verificado el 2026-10-24). Las listas sí la traen siempre.
**Errores:** `403 USER_MISMATCH` · `422`.

### `PATCH /api/v1/comments/{id}`
**Auth:** requerida.
**Usuario:** debe ser igual a `Comment.authorId` **y** `userId` (body) debe coincidir con la sesión.
Solo `body` — `parentCommentId`/`side` no son editables.

**Request body:** `{ "userId": "uuid", "body": "string" }`
**Respuesta `200`:** el `Comment` (forma completa, § Recurso `Comment`), con `editedAt` actualizado.
**Errores:** `403 USER_MISMATCH`.

### `DELETE /api/v1/comments/{id}`
**Auth:** requerida.
**Usuario:** debe ser igual a `Comment.authorId`, **o** tener rol `MODERATOR`+ en la comunidad del contenido padre — cualquiera de las dos alcanza, **y** `userId` (query param) debe coincidir con la sesión.

**Respuesta:** `204 No Content` — sin body.
**Errores:** `403 USER_MISMATCH`.
