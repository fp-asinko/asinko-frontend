# API — E01 Identidad y cuenta

**Spec:** `product/specs/E01-identidad-y-cuenta.md` · **Schema:** `Profile`, `UserBlock`, `SlugHistory` (`plan/schema-v1.prisma`)

> **Cambios del 2026-12-30 que este snapshot todavía no tiene** ([`responses/2026-12-30-backend.md`](responses/2026-12-30-backend.md), §§ 1 a 3; en `dev` y en producción). Se reemplaza cuando llegue el E01 nuevo:
>
> - **Borrar la cuenta (P-076):** `DELETE /users/{userId}` responde `204` y borra también el usuario de Supabase Auth. Un segundo `DELETE` con el token viejo da `401`. Si Supabase falla, `5xx` y no se borra nada. El body es opcional: `{ "newOwners": [{ "communityId", "userId" }] }`, con `422 INVALID_NEW_OWNER` (y `communityId`) si el grupo no es suyo o la persona no es otro miembro activo.
> - **`GET /users/{userId}/deletion-preview`** (solo el dueño): `{ groups: [{ community, outcome: MODERATOR | CHOOSE | TEAM, otherMemberCount, newOwner }] }`.
> - **Una cuenta borrada** llega con el username `del_…` y `deleted: true` en el `creator` o `author` de posts, encuestas, tesis y comentarios, en las listas de personas y en el `actor` de los avisos. El resto de las personas trae `deleted: false`.
> - **`del_` está reservado:** `422 USERNAME_RESERVED` en el alta, al cambiar el username y en `GET /usernames/{username}`, sin distinguir mayúsculas.
> - **`onboardingAnsweredAt` (P-074):** fecha ISO o `null`, en `GET /users/{userId}` y en la respuesta del `PATCH`. `null` para cualquiera que no sea el dueño.
> - **Términos:** el alta guarda `termsVersion` y `termsAcceptedAt` con el `termsAccepted: true` de siempre. Los textos del 04/01 son la `v1`.

> **Cambios del 2026-12-23 que este snapshot todavía no tiene** ([`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md), § 5; ya en `dev`). Se reemplaza cuando llegue el E01 nuevo:
>
> - `User` suma `signupProvider` (`EMAIL | GOOGLE | APPLE | LINKEDIN`, o `null`, de solo lectura), `identity` (`REAL | ALIAS`; `REAL` si `POST /users` no la manda; se cambia con `PATCH`), `savedDisplayName` (solo para el dueño) y `badges` (`FOUNDER | LINKEDIN_VERIFIED`, en lugar de `verifiedVia`; una desconocida se ignora). Con `ALIAS`, `displayName` viaja `null` en toda la API.
> - `GET /users/{userId}` trae `interests: [{ slug, name }]` solo para el dueño: la unión de los temas de sus grupos.
> - Rutas nuevas: `GET /users/{userId}/signup-prefill`, `GET /onboarding/questions` y `PUT /users/{userId}/onboarding-answers` (documentadas en § Sugerencias), y el cuestionario (`GET /quiz`, `GET`, `PUT` y `DELETE /users/{userId}/quiz`, documentadas en § El cuestionario).
> - Reddit queda afuera; Apple y LinkedIn, aceptados pero sin configurar.

---

## Recurso `User`

```
{
  "id": "uuid",
  "username": "string",         // mutable
  "usernameChangedAt": "ISO 8601 | null", // último cambio; null = nunca cambiado
  "avatarUrl": "string | null", // imagen original
  "bio": "string | null",        // hasta 2000, con saltos de línea (P-024)
  "headline": "string | null",   // hasta 100, una línea (P-019)
  "city": "string | null",       // hasta 60 (P-019)
  "links": "string[]",           // hasta 5 http(s), en el orden del usuario (P-019)
  "bannerUrl": "string | null",  // el mismo dato que el banner del canal personal (P-020)
  "email": "string",              // solo si el viewer es el propio usuario
  "countryCode": "string | null", // ISO 3166-1 alpha-2
  "countrySource": "IP | MANUAL | null",
  "language": "string | null",    // ISO 639-1
  "isPublic": "boolean",
  "status": "ACTIVE | INACTIVE | BANNED | DELETED",
  "createdAt": "ISO 8601",
  "onboardingCompletedAt": "ISO 8601 | null" // MVP-152: terminó o salteó el onboarding; null = todavía no
}
```

## Recurso `Profile`

`Profile` extiende `User` con lo que se muestra en la página de perfil — no repetimos los campos de `User` acá, se asume que la respuesta los incluye todos más estos:

```
User & {
  "points": "number",
  "badgeStatus": "NONE | IDENTITY_VERIFIED | INSTITUTIONAL",
  "accuracyRate": "number | null",     // null hasta la primera thesis resuelta
  "currentStreak": "number",
  "correctCount": "number",
  "incorrectCount": "number",
  "cancelledCount": "number",
  "isFollowedByViewer": "boolean | null", // null si no hay sesión
  "followerCount": "number",
  "followingCount": "number"
}
```

---

## Crear cuenta

### `POST /api/v1/users` — Crear usuario tras registro
**Auth:** requerida (usuario recién creado en `auth.users`, sin fila de producto todavía).
**Usuario:** sin comparación — el usuario de la sesión es quien se convierte en el `User` creado.

**Request body:**
- `username` (string, 3-30 caracteres, único) — requerido
- `ageConfirmed` (boolean, debe ser `true`) — requerido. Desde el 2026-11-25 significa "tiene 18 años o más" (P-033); el texto de los Términos está pendiente
- `termsAccepted` (boolean, debe ser `true`) — requerido
- `displayName?` (string, ≤50; `null` si es igual al username, como en `PATCH`; P-037, 2026-11-25). Si no es válido, no se crea nada: `422 DISPLAY_NAME_TOO_LONG`
- `countryCode?`, `language?`, `avatarUrl?`, `bio?`, `isPublic?` — opcionales
- cualquier otro campo *client-safe* de `User`/`Profile` no listado arriba — también aceptado, opcional

**Respuesta `201`:** el `User` creado (no el `Profile` extendido).
**Errores (P-019, P-024, 2026-10-20):** `422 HEADLINE_TOO_LONG` · `422 CITY_TOO_LONG` · `422 BIO_TOO_LONG` · `422 INVALID_LINK` (con el link en `error.link`) · `422 TOO_MANY_LINKS`.
**Errores de `username`:** `409 USERNAME_TAKEN` (sin distinguir mayúsculas desde el 2026-11-25: si existe `maria`, `Maria` está ocupado) · `422` si `ageConfirmed`/`termsAccepted` no son `true`.

### `GET /api/v1/usernames/{username}` — ¿Está libre? (P-035, 2026-11-25)
**Auth:** requerida. **Respuesta `200`:** `{ "available": boolean }`.

Ocupado: el de otra persona (aunque su perfil sea privado), uno reservado por un cambio dentro de su año, el de una cuenta borrada y el slug de un grupo. Sin distinguir mayúsculas. El propio de quien pregunta cuenta como libre. Sin `429` por ahora.
**Errores:** `401` · `422 INVALID_USERNAME`.

---

## Leer y editar

### `GET /api/v1/profiles/{identifier}`
**Público**, con más campos (`email`) si el viewer es el dueño del perfil. `{identifier}` acepta un `userId` (uuid) o un `username` indistintamente. Resuelve también `username` viejos dentro de la ventana de reserva de 1 año (`SlugHistory`); la respuesta trae siempre el `username` **actual**.

**Errores:** `404` — si `isPublic: false` y el viewer no es el dueño, o si `{identifier}` no resuelve a ningún usuario.

### `PATCH /api/v1/users/{userId}`
**Auth:** requerida.
**Usuario:** debe ser igual a `{userId}` — comparado contra la sesión.

**Request body — todos opcionales:**
- `bio?` (string, ≤2000 caracteres, con saltos de línea; P-024)
- `headline?` (string, ≤100, una línea; `null` o `""` lo borran; P-019)
- `city?` (string, ≤60; `null` o `""` la borran; P-019)
- `links?` (string[], hasta 5 `http(s)` con dominio, ≤300 cada uno; `[]` o `null` los borran; P-019)
- `avatarUrl?` · `bannerUrl?` (string | null): **solo** una imagen subida con `POST /uploads/avatar` o `POST /uploads/profile-banner`, el valor que ya tiene o `null`. Otra URL da `422`. El backend la re-codifica sin metadatos y la achica (400×400, 1500×375): **la URL guardada es distinta de la mandada**, se usa la de la respuesta (P-021).
- `isPublic?` (boolean)
- `language?` (string, ISO 639-1)
- `countryCode?` (string, ISO 3166-1 alpha-2 — setea `countrySource: MANUAL`)
- `username?` (string, 3-30 caracteres, único — ver política de cambio abajo)
- `onboardingCompleted?` (boolean, MVP-152): `true` marca `onboardingCompletedAt` (la primera vez; terminado o salteado, sin distinguir), `false` lo vuelve a `null`

**Política de cambio de `username`:** el valor viejo queda reservado 1 año; un segundo cambio exige 2 años desde el anterior (`usernameChangedAt`).

**Respuesta `200`:** el `User` actualizado (no la forma extendida `Profile`).
**Errores:** `409 USERNAME_TAKEN` (incluye un `username` reservado por otro usuario dentro de su ventana de 1 año; sin distinguir mayúsculas desde el 2026-11-25) · `429 USERNAME_CHANGE_TOO_SOON` con `retryAfter` (ISO 8601) si todavía no pasaron los 2 años del cambio anterior — ambos solo si se mandó `username`.

### `DELETE /api/v1/users/{userId}`
**Auth:** requerida.
**Usuario:** debe ser igual a `{userId}` — mismo chequeo.

Soft-delete — no borra la fila; pasa a `status: DELETED`, `username`/`avatarUrl`/`bio` se scrubbean.

Desde el 2026-11-25 (P-036): lo mismo pasa al borrar el usuario en Supabase Auth (un trigger). El username pasa a `del_<id>` y queda **trabado, sin vencimiento** (decisión de producto pendiente); el perfil se vacía (foto, bio, nombre, titular, ciudad, links), se borran sus borradores y el canal personal toma el slug `del_<id>` sin banner. Que `DELETE` también borre el usuario de Auth, más adelante.
**Respuesta:** `204 No Content` — sin body.
**Errores:** `403`.

---

## Actividad del perfil (P-012, implementado el 2026-10-13)

### `GET /api/v1/users/{userId}/content`
**Público.** Lo que publicó la persona, en cualquier comunidad, del más nuevo al más viejo. Lista estándar (`{ items: FeedItem[], nextCursor }`), con el mismo `FeedItem`, cursor y filtro `?kind=POST,POLL,THESIS` que el feed (E04). Sin borrados ni programados.

**Errores:** `404` — perfil privado para quien no es su dueño, o usuario inexistente.

### `GET /api/v1/users/{userId}/comments`
**Público.** Sus comentarios, del más nuevo al más viejo (`{ items, nextCursor }`). Cada uno es un `Comment` sin hilo, más dónde está:

```jsonc
"content": {
  "kind": "POST | POLL | THESIS", "id": "uuid", "title": "string | null",
  "community": { /* CommunitySummary */ },
  // Solo en una tesis; null en posts y encuestas (2026-11-25). Una cualitativa, sin activo ni objetivo.
  "thesis": { "assetSymbol": "string | null", "targetPrice": "number | null", "targetDirection": "ABOVE | BELOW | EQUALS | null", "deadline": "ISO 8601" } | null
}
```

`title` es el título del post, la pregunta de la encuesta o el claim de la tesis. **Una tesis sin claim trae `title: null`** (P-042): el título se arma con su apuesta (`thesis`). Sin comentarios borrados ni en contenido borrado o programado.

**Errores:** `404` — perfil privado para quien no es su dueño, o usuario inexistente.

## Subida de foto y banner (P-021, implementado el 2026-10-20)

### `POST /api/v1/uploads/avatar` · `POST /api/v1/uploads/profile-banner`
**Auth:** requerida. El mismo flujo que `POST /uploads/post-image` (E03): `{ userId, contentType, size }` → `{ uploadUrl, imageUrl, path }`. JPEG, PNG, WebP o GIF, hasta 5 MB, nunca SVG. El `imageUrl` se manda en `PATCH /users/{userId}` como `avatarUrl` o `bannerUrl`.

## El perfil como vidriera (implementado el 2026-10-20)

### `GET /api/v1/users/{userId}/featured` (P-025)
**Público**, con la visibilidad del perfil (privado → `404` para quien no es su dueño). Hasta 3, del último destacado al primero; lo borrado no viene ni cuenta para el tope.

```jsonc
{ "items": [{ "kind": "POST | POLL | THESIS", "content": { /* Post | Poll | Thesis */ }, "featuredAt": "ISO 8601" }] }
```

### `POST /api/v1/users/{userId}/featured` · `DELETE /api/v1/users/{userId}/featured/{kind}/{id}?userId=`
**Auth:** requerida (el dueño). `POST` `{ userId, kind, id }` (`kind` sin distinguir mayúsculas) → la lista: `201` si lo agregó, `200` si ya estaba. `DELETE` → `204`, también si no estaba.
**Errores:** `409 FEATURED_LIMIT` (con 3) · `403 NOT_OWNER` · `404` si no existe, está borrado, programado o es de otro `kind`.

### `GET /api/v1/users/{userId}/active-communities?days=&limit=` (P-027)
**Público.** `{ items: [{ community: CommunitySummary, postCount }] }`, de más publicaciones a menos. Cuenta posts, encuestas **y tesis** de los últimos `days` días (1 a 365, por defecto 90); `limit` de 1 a 20 (por defecto 5). No incluye el canal personal. Fuera de rango, `422`.

## Follow

### `PUT /api/v1/users/{userId}/follow/{targetUserId}` · `DELETE /api/v1/users/{userId}/follow/{targetUserId}`
**Auth:** requerida.
**Usuario:** debe ser igual a `{userId}` — comparado contra la sesión.

Idempotente.

**Respuesta `200`** (`PUT`):

| Campo | Tipo |
|---|---|
| `isFollowedByViewer` | `true` |
| `followerCount` | number |

`DELETE` → `204 No Content`.
**Errores:** `403` · `422 CANNOT_FOLLOW_SELF` — si `{userId}` === `{targetUserId}`.

### `GET /api/v1/users/{userId}/followers` · `GET /api/v1/users/{userId}/following`
**Público** (sujeto a `isPublic` del perfil consultado).

- **`followers`** = miembros de la `PERSONAL_CHANNEL` de `{userId}`.
- **`following`** = otras `PERSONAL_CHANNEL` de las que `{userId}` es miembro (excluye la propia).

Lista paginada por cursor, forma resumida de `User`: `id`, `username`, `displayName`, `avatarUrl`, `accuracyRate` e `isFollowedByViewer` (`boolean | null`: `null` sin sesión y en la fila del propio viewer; P-017, 2026-10-20).

**`following` del propio viewer (P-051, 2026-11-25):** cada fila trae `isFavorite` (`boolean`; `null` para cualquier otro viewer) y el orden es favoritos primero, después por la última publicación en el canal de cada persona. Para otro viewer, el orden de siempre.

---

## Sugerencias (MVP-152; P-052, 2026-11-25)

### `GET /api/v1/onboarding/suggestions?interests=&communities=12&users=8`
**Auth:** requerida.

```jsonc
{
  "communities": [{ /* CommunitySummary */ "description": "string | null", "memberCount": 0, "topPost": { "id", "title" } | null }],
  "users": [{ "id", "username", "displayName", "avatarUrl", "headline", "accuracyRate" }]
}
```

Comunidades donde la persona no está, nunca canales personales, de más miembros a menos (sin `interests`, las más populares). `communities` de 1 a 30; `users` de 0 a 20 (`0`: no calcula personas).

Con `interests` (slugs de `GET /interests`, separados por coma): las comunidades con esas etiquetas, las de los activos de esas clases (`crypto` trae $BTC, $ETH…) y la del país de la persona. Las personas son las que más publicaron en esas comunidades en los últimos 90 días; si no alcanza, las más seguidas. Solo perfiles públicos, nunca uno mismo, a quien ya sigue ni alguien con un bloqueo de por medio.

### `GET /api/v1/interests?locale=`
**Auth:** no requerida.

```jsonc
// GET /api/v1/interests?locale=en
{ "items": [{ "slug": "stocks", "name": "Stocks" }, { "slug": "ai", "name": "Artificial intelligence" }] }
```

Los temas para elegir en el onboarding (MVP-152, 2026-10-22): las mismas etiquetas que usa Explore para saber qué comunidades se parecen. `locale` acepta `es`, `en` y `pt`; sin él, o con otro valor, en español. Alfabéticos por `name` en ese idioma. El `slug` no cambia con el idioma. Un tema sin traducción viene en español (respuesta del 2026-12-15, `specs/backend-answer-1215`).

Al terminar o saltear el onboarding: `PATCH /users/{userId}` con `{ "onboardingCompleted": true }`. Los intereses elegidos no se guardan.

### `GET /api/v1/users/{userId}/signup-prefill` (2026-12-23)
**Auth:** requerida; el `userId` es el de la sesión (`403 USER_MISMATCH`).

```jsonc
{
  "provider": "GOOGLE",                  // EMAIL | GOOGLE | APPLE | LINKEDIN
  "name": "string | null",
  "avatarUrl": "string | null",          // ya copiada a nuestro storage (Google y LinkedIn), 400×400
  "usernameSuggestion": "string | null", // libre al momento de pedirlo; Apple sin nombre: inversor_NNNN
  "identitySuggestion": "ALIAS",         // GOOGLE y APPLE: ALIAS; LINKEDIN: REAL; EMAIL: null
  "isPublicSuggestion": true             // APPLE: false; el resto: true; EMAIL: null
}
```

Lo que la red dio al crear la cuenta, para llenar "Completa tu perfil". El front manda la identidad elegida en `POST /users`: si no la manda, queda `REAL`.

### `GET /api/v1/onboarding/questions?locale=` (2026-12-23)
**Auth:** no requerida.

```jsonc
{ "items": [{ "id": "uuid", "slug": "experience", "text": "string",
              "showIf": { "questionId": "uuid", "optionIds": ["uuid"] } | null,
              "options": [{ "id": "uuid", "slug": "beginner", "text": "string" }] }] }
```

Una pregunta con `showIf` se muestra solo si la respuesta a `questionId` es una de `optionIds`. En `dev` hay tres de ejemplo, marcadas `[ejemplo]`: las de verdad las define el PO.

### `PUT /api/v1/users/{userId}/onboarding-answers` (2026-12-23)
**Auth:** requerida; el `userId` es el de la sesión.

```jsonc
// Request
{ "answers": [{ "questionId": "uuid", "optionId": "uuid" }] }
// 200
{ "suggestedTopics": ["crypto", "macro"] }   // slugs de temas que existen
```

Reemplaza las respuestas anteriores. `422 INVALID_ANSWER` con `index` si una opción no es de su pregunta, si una pregunta se repite, si no existe o si `showIf` la oculta con las demás respuestas. Con respuestas guardadas, `GET /onboarding/suggestions` sin `interests` usa sus temas: esos grupos vienen primero con `reason: "MATCH"`; el resto, populares, con `reason: null`.

**Campos nuevos de las sugerencias (2026-12-23):** cada comunidad trae `topics: [{ slug, name }]` (en el idioma de `?locale=`) y `reason`; `topPost` y `latestPost` tienen la forma `{ id, title, type: POST | THESIS | POLL, community: { slug }, author: { username }, createdAt, meta }`, con en `meta` solo lo de su tipo (`score` y `commentCount`; `conviction` y `deadline`; `voteCount`). Cada persona suma `identity`, `badges`, `resolvedTheses`, `activeCommunities: [{ slug }]` (hasta 3, de los últimos 90 días) y `latestPost`.

**`onboardingAnsweredAt` (P-074, 2026-12-30):** en el `User` del dueño, fecha ISO o `null` si nunca respondió; para cualquier otro, `null`. También en la respuesta del `PATCH`.

---

## El cuestionario (2026-12-23 § 5.6; forma leída de `dev` el 2026-12-26)

El motor y las rutas están listos. El contenido de `dev` es de ejemplo: 12 preguntas en 4 dimensiones y 4 inversores inventados, sin fotos, con `[ejemplo]` (`[example]`, `[exemplo]`) en los textos. Las preguntas, los perfiles y las fotos reales los decide el PO con legal (`specs/investor-quiz`).

### `GET /api/v1/quiz?locale=` (2026-12-23)
**Auth:** no requerida.

```jsonc
{
  "dimensions": [{ "slug": "risk", "name": "string", "leftLabel": "string", "rightLabel": "string" }],
  "questions": [{ "id": "uuid", "position": 1, "dimension": "risk", "kind": "LIKERT", "text": "string",
                  "options": [{ "id": "uuid", "text": "string" }] }],   // sin lo que vale cada opción
  "investors": [{ "slug": "string", "name": "string", "description": "string" }]   // sin perfil ni foto
}
```

Los ids son los mismos en los tres idiomas. En `dev`, `kind` es siempre `LIKERT` con 5 opciones; el front lo lee como texto.

### `GET /api/v1/users/{userId}/quiz` · `PUT` · `DELETE` (2026-12-23)
**Auth:** requerida; el `userId` es el de la sesión.

```jsonc
// PUT: request. Agrega o cambia respuestas, sin borrar las que no vienen.
{ "answers": [{ "questionId": "uuid", "optionId": "uuid" }] }
// GET y PUT: 200
{
  "answered": 12, "total": 50,
  "answers": [{ "questionId": "uuid", "optionId": "uuid" }],
  "preview": { "pct": 71, "blurLevel": 2, "photoUrl": "string | null" } | null,   // desde la 5.ª respuesta, hasta terminar
  "result": {                                                                    // con todas respondidas
    "investor": { "slug", "name", "description", "photoUrl": "string | null", "photoLicense": "string | null" },
    "pct": 88,
    "you": { "risk": 70 },              // 0..100 por dimensión
    "investorProfile": { "risk": 80 },
    "ranking": [{ "slug", "name", "pct" }],   // los 5 más parecidos
    "completedAt": "ISO 8601"
  } | null
}
// DELETE: 204, empieza de nuevo.
```

- **Errores:** `422 INVALID_ANSWER` con `index`; `422 VALIDATION_ERROR` si `answers` está vacío.
- **El cálculo:** cada dimensión es el promedio de sus respuestas × 100; la semejanza, 100 − (diferencia promedio con el inversor) × 1,2, entre 40 y 97; el adelanto, pct × (0,75 + 0,25 × respondidas / total).
- **Las fotos:** 4 versiones borrosas por foto (`blurLevel` 0 es la más borrosa); la foto sin borrar viaja solo en el resultado.

---

## Bloqueo

### `PUT /api/v1/users/{userId}/block/{targetUserId}` · `DELETE /api/v1/users/{userId}/block/{targetUserId}`
**Auth:** requerida.
**Usuario:** debe ser igual a `{userId}` — comparado contra la sesión. `{targetUserId}` es a quién se bloquea/desbloquea.

Idempotente.

**Respuesta `200`** (`PUT`): `{ "blocked": true }`. `DELETE` → `204 No Content`.
**Errores:** `403`.
