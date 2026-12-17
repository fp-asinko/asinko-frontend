# API — E04 Feed y descubrimiento

**Spec:** `product/specs/E04-feed-y-descubrimiento.md` · **Schema:** sin tablas propias — deriva de `Post`/`Thesis`/`Poll` + `CommunityMembership` (ver nota en `plan/schema-v1.md`)

---

## Recurso `FeedItem`

Union discriminada por `kind`:

```
{
  "kind": "POST" | "THESIS" | "POLL" | "THOUGHT" | "AD",   // THOUGHT: un post de tipo THOUGHT (2026-10-23); AD: propuesta P-031
  "content": Post | Thesis | Poll
}
```

**`reason`** (respuesta del backend del 2026-10-20, adoptada en `specs/explore-v1`): por qué Explore muestra el ítem. Solo en `GET /feed/explore` sin `?community`; en los demás feeds viene `null`.

```
"reason": {
  "type": "FOLLOWING" | "SIMILAR" | "COUNTRY" | "TRENDING",
  "via": { "id", "slug", "name", "type", "avatarUrl" } | null,  // solo SIMILAR: la comunidad seguida que lo trajo
  "countryCode": "AR" | null                                     // solo COUNTRY
} | null
```

### `GET /api/v1/feed/following`
**Auth:** requerida.
**Usuario:** sin comparación — el feed es implícitamente el del propio usuario, no hay parámetro de usuario en esta ruta.

**Query params:** `cursor?` (paginación estándar, ver `README.md`)
**Respuesta `200`:** lista estándar de `FeedItem` más `requestId` (`{ "items": FeedItem[], "nextCursor": "string | null", "requestId": "uuid | null" }`). Si el usuario no sigue ninguna comunidad todavía, responde `200` con `items: []` y `requestId: null`.

### `GET /api/v1/feed/explore`
**Público.** Mismo shape de respuesta que Following. Sin `?community` es el feed rankeado (lo popular de lo que seguís, comunidades parecidas, tu país y lo popular), con `reason` en cada ítem; con `?community`, la pestaña de una comunidad, cronológica.

**Query params:** `cursor?`, `community?` (slug, filtra Explore a una sola comunidad), `kind?` (`POST`, `POLL`, `THESIS`, `THOUGHT`, separados por coma). `kind=POST` no incluye los thoughts: hay que pedir `THOUGHT` (2026-10-23).

### `POST /api/v1/feed/impressions`
**Auth:** opcional. Con sesión, `userId` tiene que ser el de la sesión; sin sesión, `null`.

**Request body:**
```
{
  "userId": "uuid | null",
  "requestId": "uuid",            // el de la página del feed
  "events": [{ "contentId": "uuid", "type": "SEEN" | "OPEN", "dwellMs?": 0..3600000 }]   // 1 a 100
}
```
- `SEEN`: la tarjeta estuvo visible al menos al 50 % durante 1 s o más. `OPEN`: se abrió el detalle.
- Lo que no corresponde a ese `requestId` (o a ese usuario) se ignora sin error.

**Respuesta `204`.**

---

## Búsqueda

### `GET /api/v1/search`
**Público** (MVP-193, en `dev` de `asinko-app`; snapshot del 2026-12-06, `specs/search`; `description`, `viewerMembership` y los límites, respuesta del 2026-12-15, `specs/backend-answer-1215`).

**Query params** (todos opcionales; lo inválido se ignora, **nunca devuelve error**):

| Param    | Qué es                                                                                                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`      | Texto. Se recorta. Ignora acentos y mayúsculas                                                                                                      |
| `type`   | `asset`, `community`, `user` o `content`. Sin `type`: vista previa de los cuatro                                                                   |
| `kind`   | Solo con `type=content`: filtra por tipo de contenido, como el feed                                                                                 |
| `asset`  | Solo con `type=content`: **id** (uuid) de un activo. Lo que lo menciona, sus tesis y lo publicado en su comunidad. Con `asset`, `q` puede ir vacío |
| `cursor` | Solo con `type`. Opaco                                                                                                                              |

**Respuesta `200`** (siempre las cinco claves; las que no se pidieron, vacías):

```
{
  "assets": Asset[],                // el mismo shape que GET /assets
  "communities": [{ "id", "slug", "name", "type", "avatarUrl", "memberCount",
                    "description": string | null,
                    "viewerMembership": "MEMBER" | "MODERATOR" | "PRINCIPAL_MODERATOR" | null }],
  "users": [{ "id", "username", "displayName", "avatarUrl", "accuracyRate" }],
  "content": FeedItem[],            // mismo shape que el feed
  "nextCursor": string | null       // solo con type
}
```

- **Sin `type`:** hasta 10 de cada arreglo; `nextCursor` siempre `null`. Sin `q`, todo vacío.
- **Con `type`:** ese arreglo solo, de a 20, con `nextCursor`. Para `asset`, `community` y `user` el cursor es un offset; para `content`, fecha e id.
- **Una sola letra:** busca solo por prefijo y no busca contenido (salvo `type=content` con `asset`).
- **Orden:** activos, grupos y personas por coincidencia (exacta, empieza con, contiene) y después por símbolo, miembros o username; el contenido, del más nuevo al más viejo.
- **Qué entra:** grupos `USER_PUBLIC`, `SYSTEM_GEO` y `SYSTEM_CATEGORY` (no los de activos ni los canales personales); perfiles públicos y no borrados; con sesión, sin los usuarios bloqueados en cualquier dirección.
- `displayName` es `null` si coincide con el username.
- Los prefijos `$ # @` no los interpreta el backend: los saca el front.
- **Grupos:** `description` completa, sin recortar, y `viewerMembership` como en `GET /communities/{slug}`: `null` sin sesión o si no sos miembro. Con y sin `type=community`.
- **Límites:** `%`, `_` y `\` se buscan literales; `q` se corta en 100 caracteres, sin error; activos, grupos y personas llegan hasta 1.000 resultados (50 páginas) y después `nextCursor: null`. El contenido no tiene tope. 60 búsquedas por minuto (`README.md § Convenciones`).
