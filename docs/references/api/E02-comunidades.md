# API — E02 Comunidades

**Spec:** `product/specs/E02-comunidades.md` · **Schema:** `Community`, `CommunityMembership`, `SlugHistory` (`plan/schema-v1.prisma`)

> **Cambios del 2026-12-23 que este snapshot todavía no tiene** ([`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md), §§ 2, 4 y 5.4; ya en `dev`). Se reemplaza cuando llegue el E02 nuevo:
>
> - **Slug en CamelCase** (P-068): `^[A-Za-z][A-Za-z0-9]{2,29}$`. La regla vieja de P-048 se acepta hasta que el front avise que cambió el formulario. Se guarda como se escribió y se compara sin distinguir mayúsculas (`409 SLUG_TAKEN`, y las rutas por slug resuelven en cualquier caso). Cambiar solo las mayúsculas no reserva el slug viejo ni toca `slugChangedAt`.
> - **Widgets** (P-028): `GET /communities/{slug}/widgets` → `{ updatedAt, items }`; `PUT` con `{ userId, ifUpdatedAt?, items }`. Errores: `409 WIDGETS_CONFLICT`, `403 NOT_MODERATOR`, `422 TOO_MANY_WIDGETS`, `422 INVALID_WIDGET` (con `index` y `field`) y `422 WIDGETS_NOT_SUPPORTED` (grupos de un activo y canales personales).
> - `POST /uploads/community-image` acepta un `communityId` opcional (P-029).
> - `topics: [{ slug, name }]` en `GET /communities` y `GET /communities/{slug}`, no en `CommunitySummary`.

---

## Recurso `Community`

```
{
  "id": "uuid",
  "slug": "string",              // mutable
  "slugChangedAt": "ISO 8601 | null", // último cambio de slug; null = nunca cambiado
  "name": "string",
  "description": "string | null",
  "avatarUrl": "string | null",
  "bannerUrl": "string | null",
  "type": "SYSTEM_ASSET | SYSTEM_GEO | SYSTEM_CATEGORY | USER_PUBLIC | PERSONAL_CHANNEL",
  "assetId": "uuid | null",      // solo SYSTEM_ASSET
  "mainUrl": "string | null",    // link externo opcional (sitio del proyecto/activo)
  "rules": "string | null",
  "memberCount": "number",
  "createdByProfileId": "uuid | null", // null = comunidad del sistema
  "createdAt": "ISO 8601",
  "viewerMembership": "MEMBER | MODERATOR | PRINCIPAL_MODERATOR | null" // null si no hay sesión o no es miembro
}
```

### `GET /api/v1/communities` — Listado
**Público.** Paginado por cursor. Query params: `type` (filtra por `CommunityType`; varios separados por coma desde el 2026-11-25, uno desconocido se ignora — P-051), `search` (matchea `name`/`slug`), `mine=true` (las del viewer, favoritos primero y después por actividad) y `sort=members` (de más miembros a menos, desempate por `id`; se ignora con `mine=true` — P-052).

**Slugs de las comunidades de activo (2026-11-25):** en minúscula, sin `/` y con `-` en lugar de `.` (`btc`, `brk-b`). Los viejos (`BTC`) siguen resolviendo y no vencen. El front toma el slug de `linkedCommunity.slug` y enlaza un activo por su **símbolo**, nunca por su slug.

### `GET /api/v1/communities/{slug}`
**Público.** Resuelve también `slug` viejos dentro de la ventana de reserva de 1 año (`SlugHistory`); la respuesta trae el `slug` **actual**.

**Errores:** `404`.

### `POST /api/v1/communities` — Crear comunidad de usuario
**Auth:** requerida.
**Usuario:** sin ownership, `userId` explícito — `userId` (body) debe coincidir con la sesión.

Solo produce `type: USER_PUBLIC`.

**Request body:** `userId` (uuid, quien crea — debe coincidir con la sesión), `slug`, `name`, `description?`, `avatarUrl?`, `bannerUrl?`, `mainUrl?`, `rules?`

`avatarUrl?` · `bannerUrl?`: **solo** una imagen subida con `POST /uploads/community-image` por la misma persona. El backend la re-codifica sin metadatos y la achica, como la foto del perfil: la URL guardada es la de la respuesta (`4a07959`, 2026-10-22).

**Errores:** `403 USER_MISMATCH` · `409 SLUG_TAKEN` (incluye un `slug` reservado por otra comunidad dentro de su ventana de 1 año) · `422 INVALID_SLUG` con `error.field: "slug"` · `422 VALIDATION_ERROR` con `error.field` (`name`, `description`, `rules` o `mainUrl`).

**Límites (P-048, 2026-11-25), también en `PATCH`:** `slug` de 3 a 30, minúsculas y dígitos con guiones simples entre ellos; `name` de 3 a 50, recortado; `description` ≤500; `rules` ≤2000; `mainUrl` `http(s)` ≤300 (`""` o `null` lo borran). Los grupos que ya existen conservan su slug.

### `PATCH /api/v1/communities/{slug}`
**Auth:** requerida.
**Usuario:** debe tener rol `MODERATOR` o `PRINCIPAL_MODERATOR` en la `CommunityMembership` de esa comunidad, **y** `userId` (body) debe coincidir con la sesión. Excepción: cambiar `slug` exige `PRINCIPAL_MODERATOR`.

**Request body:** `userId` (uuid, requerido) + campos editables. Edita `name`, `description`, `avatarUrl`, `bannerUrl`, `mainUrl`, `rules`. No permite cambiar `type`.

**`slug?` — mutable, con restricciones por tipo:**
- `USER_PUBLIC`: editable acá, requiere rol `PRINCIPAL_MODERATOR`. El valor viejo se reserva 1 año en `SlugHistory`, segundo cambio exige 2 años desde el anterior (`slugChangedAt`).
- `PERSONAL_CHANNEL`: no editable acá — cambia vía `PATCH /users/{userId}` (E01). Un `slug?` en el body de un `PATCH` sobre una `PERSONAL_CHANNEL` es ignorado.
- `SYSTEM_ASSET` / `SYSTEM_GEO` / `SYSTEM_CATEGORY`: no editable — `422` si se intenta.

**Errores (además de los de arriba):** `403 USER_MISMATCH` · `409 SLUG_TAKEN` · `429 SLUG_CHANGE_TOO_SOON` con `retryAfter` — estos dos últimos solo si se mandó `slug`.

### `POST /api/v1/uploads/community-image` — Subir la foto o el banner de un grupo
**Auth:** requerida (2026-10-22). El mismo flujo que `POST /uploads/avatar` (E01): `{ userId, contentType, size }` → `201 { uploadUrl, imageUrl, path }`, sin el grupo: sirve antes de crearlo. El `imageUrl` se manda como `avatarUrl` o `bannerUrl` en `POST /communities` o `PATCH /communities/{slug}`. Un `communityId` en el body se ignora.

---

## Membresía

### `PUT /api/v1/communities/{slug}/members/{targetUserId}` — Unirse / agregar miembro (= seguir, si `{slug}` es una `PERSONAL_CHANNEL`)
**Auth:** requerida.
**Usuario:** `userId` (body) === `{targetUserId}` (se une a sí mismo) **o** quien llama tiene rol `MODERATOR`/`PRINCIPAL_MODERATOR` en esa comunidad (agrega a un tercero); en cualquier caso `userId` debe coincidir con la sesión. Excepción `PERSONAL_CHANNEL`: solo `userId` === `{targetUserId}`.
`{targetUserId}` es el miembro que se agrega (no necesariamente quien llama); `userId` identifica a quien llama y se compara contra la sesión.

Idempotente.

**Request body:** `{ "userId": "uuid" }` — requerido.
**Errores:** `403 USER_MISMATCH`.

### `DELETE /api/v1/communities/{slug}/members/{targetUserId}` — Dejar / quitar miembro (= dejar de seguir / sacarse un seguidor, si `{slug}` es una `PERSONAL_CHANNEL`)
**Auth:** requerida.
**Usuario:** `userId` (query) === `{targetUserId}` (deja su propia membresía) **o** quien llama tiene rol `MODERATOR`/`PRINCIPAL_MODERATOR` en esa comunidad (remueve a un tercero); en cualquier caso `userId` debe coincidir con la sesión.
`{targetUserId}` es el miembro que se remueve, no necesariamente quien llama.

Restricciones de estado, no de identidad:
- `403 CANNOT_LEAVE_AS_PRINCIPAL_MODERATOR` — quien llama es el único `PRINCIPAL_MODERATOR` y se está removiendo a sí mismo (tiene que transferir el rol primero). Aplica solo a self-removal. Sobre una `PERSONAL_CHANNEL` este error es permanente — el dueño nunca puede dejar su propia `PERSONAL_CHANNEL`.
- `403 CANNOT_REMOVE_MODERATOR` — un `MODERATOR` (no `PRINCIPAL_MODERATOR`) intenta remover a un tercero que tiene rol `MODERATOR` o `PRINCIPAL_MODERATOR`.
- `403 USER_MISMATCH` — el `userId` del query param no coincide con la sesión.

Idempotente.

### `GET /api/v1/communities/{slug}/members`
**Público.** Lista paginada, forma resumida de `Profile` + `role`, con `displayName` e `isFollowedByViewer` (`boolean | null`: `null` sin sesión y en la fila del propio viewer; P-017, 2026-10-20).

### `PATCH /api/v1/communities/{slug}/members/{targetUserId}` — Cambiar rol
**Auth:** requerida.
**Usuario:** debe tener rol `PRINCIPAL_MODERATOR` en la `CommunityMembership` de esa comunidad, **y** `userId` (body) debe coincidir con la sesión. No disponible en `PERSONAL_CHANNEL`: `422` siempre.

**Request body:** `{ "userId": "uuid", "role": "MEMBER | MODERATOR | PRINCIPAL_MODERATOR" }` — `userId` identifica a quien hace el cambio, distinto de `{targetUserId}` en la URL (el miembro objetivo cuyo rol cambia).
**Respuesta `200`:** `{ "targetUserId": "uuid", "role": "MEMBER | MODERATOR | PRINCIPAL_MODERATOR" }` — `targetUserId` es el miembro objetivo, nunca quien llama.
**Errores:** `403 USER_MISMATCH` · `422` si la comunidad es `PERSONAL_CHANNEL`.
