# API — E11 Thesis

**Spec:** `product/specs/E11-contenido-finanzas.md` · **Schema:** `Content`, `Thesis`, `ThesisUpdate`, `ThesisResolutionVote` (`plan/schema-v1.prisma`)

---

## Recurso `Thesis`

```
{
  "id": "uuid",
  "communityId": "uuid",
  "asset": {
    "id", "symbol", "name",
    "logoUrl": "string | null",          // P-041, el avatar de su comunidad
    "price": "number | null",            // P-044, los mismos campos que GET /assets/{symbol}
    "priceChangePct": "number | null",
    "priceUpdatedAt": "ISO 8601 | null",
    "priceStale": "boolean"
  } | null,
  "claim": "string | null",              // P-042: opcional desde 2026-11-25
  "reasoning": "string | null",
  "conviction": "LOW | MEDIUM | HIGH | EXTREME",
  "deadline": "ISO 8601",
  "referencePrice": "number | null",
  "referencePriceAt": "ISO 8601 | null",
  "targetPrice": "number",
  "targetDirection": "ABOVE | BELOW | EQUALS",
  "state": "OPEN | EXPIRED | CORRECT | INCORRECT | DISPUTED | CANCELLED",
  "resolvedAt": "ISO 8601 | null",
  "resolutionPrice": "number | null",
  "resolutionSource": "AUTOMATIC | COMMUNITY | ADMIN | null",
  "cancelledAt": "ISO 8601 | null",
  "cancellationReason": "string | null",
  "disclaimerAcceptedAt": "ISO 8601",
  "creator": { "id", "username", "avatarUrl", "accuracyRate", "resolvedCount" } | null,
  "creatorType": "USER | SYSTEM",
  "authorSequence": "number | null",     // P-047: su número entre las del autor, desde 1; null en las del sistema
  "score": "number",
  "viewerVote": "1 | -1 | null",
  "argumentCounts": { "pro": "number", "contra": "number" },
  "canCancel": "boolean",
  "agreement": { "yes", "no", "viewerVote": "YES | NO | null", "canVote": "boolean" },  // P-043
  "publishedAt": "ISO 8601",
  "createdAt": "ISO 8601"
}
```

- **`creator.accuracyRate`** viene `null` hasta 5 tesis acertadas + erradas (`resolvedCount`, P-045, E12). El front no aplica umbral propio.
- Respuesta del backend del 2026-11-25: `docs/references/api/responses/2026-11-25-backend.md` (adoptado en `specs/backend-answer-1125`).

### `POST /api/v1/theses` — Crear thesis
**Auth:** requerida.
**Usuario:** sin ownership, `userId` explícito — `userId` (body) debe coincidir con la sesión.

**Request body:**
- `userId` (uuid, requerido)
- `communityId` (uuid, requerido)
- `assetSymbol` (string, requerido)
- `claim` (string, ≤280, opcional: omitido, `null` o en blanco se guarda `null`; P-042)
- `reasoning` (string, opcional, igual que `claim`)
- `conviction` (`LOW|MEDIUM|HIGH|EXTREME`, requerido)
- `deadline` (ISO 8601, requerido — entre 24h y 5 años desde ahora)
- `targetPrice` (number, requerido)
- `targetDirection` (`ABOVE|BELOW|EQUALS`, requerido)
- `disclaimerAccepted` (boolean, requerido, debe ser `true`)
- `draftId` (uuid, opcional): publica desde un borrador y lo borra en la misma operación. Uno ajeno o inexistente da `404` y no publica (P-038).

**Respuesta `201`:** la `Thesis` creada.
**Errores:** `403 USER_MISMATCH` · `422 DEADLINE_OUT_OF_RANGE` · `422 CLAIM_TOO_LONG` · `422 VALIDATION_ERROR` · `422 DISCLAIMER_NOT_ACCEPTED` · `404 ASSET_NOT_FOUND` · `404` (borrador) · `429 RATE_LIMITED`: más de **10 tesis en 24 horas** por cuenta, contando las canceladas, con `error.retryAfter` (cuándo se libera el próximo lugar; P-042)

### `GET /api/v1/theses/{id}` — Detalle
**Público.**

**Respuesta `200`:** la `Thesis` (forma completa, § Recurso `Thesis`).
**Errores:** `404`

### `PUT /api/v1/theses/{id}/cancel` — Cancelar
**Auth:** requerida.
**Usuario:** debe ser igual a `Content.creatorId` **y** `userId` (body) debe coincidir con la sesión.

**Request body:** `{ "userId": "uuid", "reason": "string" }`
**Respuesta `200`:** la `Thesis` (forma completa, § Recurso `Thesis`), con `state: "CANCELLED"`, `cancelledAt`/`cancellationReason` seteados.
**Errores:** `403 USER_MISMATCH` · `409 THESIS_NOT_CANCELLABLE` — si `state != OPEN`, o dentro del 10% final de la ventana publicación→deadline.

---

## Actualizaciones del creador

### `GET /api/v1/theses/{id}/updates` — Lista de actualizaciones
**Público.**

**Respuesta `200`:** `{ "items": [{ "id", "body", "createdAt", "author": { "id", "username", "avatarUrl" } }] }`, sin paginar. Así lo dicen E11 y `openapi.yaml` (backend 2026-11-25, P-039): el snapshot anterior decía una lista suelta por error.

### `POST /api/v1/theses/{id}/updates` — Publicar actualización
**Auth:** requerida.
**Usuario:** debe ser igual a `Content.creatorId` **y** `userId` (body) debe coincidir con la sesión.

**Request body:** `{ "userId": "uuid", "body": "string" }` (hasta 2000 caracteres, P-039)
**Respuesta `201`:** `{ "id", "body", "createdAt", "author": { "id", "username", "avatarUrl" } }`
**Errores:** `403 USER_MISMATCH` · `409 THESIS_NOT_OPEN` — si `state != OPEN` · `422 VALIDATION_ERROR` — más de 2000.

---

## "¿Se cumple?" (P-043, backend 2026-11-25)

### `PUT /api/v1/theses/{id}/agreement` — Responder o cambiar la respuesta
**Auth:** requerida. **Request body:** `{ "userId": "uuid", "value": "YES" | "NO" }`

### `DELETE /api/v1/theses/{id}/agreement?userId=` — Quitarla
**Auth:** requerida.

**Respuesta `200` (los dos):** `{ "yes", "no", "viewerVote", "canVote" }`, también al quitar sin haber respondido. Los conteos se congelan al cerrarse. Sin rate limit propio.
**Errores:** `401` · `403 USER_MISMATCH` · `403 OWN_THESIS` · `404` · `409 THESIS_CLOSED` (también con el deadline vencido aunque siga `OPEN`; `canVote` ya es `false`) · `409 CONTENT_DELETED` · `422 VALIDATION_ERROR`.

---

## Activos con más tesis (P-040, backend 2026-11-25)

### `GET /api/v1/theses/top-assets?days=30&limit=10`
**Público.** `{ "items": [{ "community": CommunitySummary, "thesisCount": number }] }`: comunidades `SYSTEM_ASSET` por tesis publicadas en la ventana (abiertas y resueltas, no canceladas ni borradas), de más a menos y a igual cantidad por slug. `days` de 1 a 365, `limit` de 1 a 20; fuera de rango, `422`.

---

## Borradores de tesis (P-038, backend 2026-11-25)

`POST /api/v1/drafts` y `PATCH /api/v1/drafts/{draftId}` aceptan `type: "THESIS"`, con el claim en `title`, el razonamiento en `body` y:

```
"thesis": {
  "assetSymbol": "string | null",   // en mayúscula, sin resolver
  "targetPrice": "number | null",
  "targetDirection": "ABOVE | BELOW | null",
  "deadline": "ISO 8601 | null",    // sin validar contra el rango
  "conviction": "LOW | MEDIUM | HIGH | EXTREME | null"
}
```

Nada es obligatorio; el tope de 20 cuenta todos los borradores. En `PATCH`, `thesis` se mezcla con lo que hay (`null` en un campo lo borra; `thesis: null`, todos). `thesis` es `null` en los demás tipos, y mandarlo con otro tipo da `422`.

---

## Voto de resolución comunitaria

### `PUT /api/v1/theses/{id}/resolution-vote`
**Auth:** requerida.
**Usuario:** sin ownership, `userId` explícito — `userId` (body) debe coincidir con la sesión.

**Request body:** `{ "userId": "uuid", "choice": "YES" | "NO" | "DISPUTED" }`
**Respuesta `200`:** `{ "choice": "YES" | "NO" | "DISPUTED" }`
**Errores:** `403 USER_MISMATCH` · `409 THESIS_NOT_PENDING_RESOLUTION` — si `state != EXPIRED` o la thesis es cualitativa.
