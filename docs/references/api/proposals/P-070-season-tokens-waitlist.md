# P-070: Lista de espera de Season Tokens

**Estado:** fuera de amigos y familia (backend, 2026-12-30). Propuesta (2026-12-23), mockeada (`src/mocks/waitlists.ts`).

**Endpoints:** `GET /api/v1/waitlists/{name}?userId=` y `PUT /api/v1/waitlists/{name}`. Hoy `name` es solo `season-tokens`.

**Motivo:** el banner de Season Tokens de la columna derecha del Home tiene "Notify me at launch" (`specs/season-tokens-banner`). Con sesión, la persona se anota para que le avisen cuando salgan los tokens; si ya está anotada, el banner dice "You're on the list". El aviso al lanzar (mail o notificación) lo manda el backend; el front solo anota.

**Cambio:**

```
GET /api/v1/waitlists/{name}?userId={uuid}
  200 { "joined": boolean }
  401 sin sesión · 403 USER_MISMATCH · 404 NOT_FOUND (otra lista) · 422 VALIDATION_ERROR

PUT /api/v1/waitlists/{name}   { "userId": uuid }
  200 { "joined": true }        idempotente: anotarse dos veces no es un error
  401 · 403 USER_MISMATCH · 404 NOT_FOUND · 422 VALIDATION_ERROR
```

- **Por qué `PUT`:** el resultado es el mismo con uno o con varios pedidos, y el front no necesita distinguir "ya estaba".
- **Por qué `waitlists/{name}`:** sirve para otras listas (el Creator Program, la app) sin otro endpoint.
- Salir de la lista no hace falta por ahora.
