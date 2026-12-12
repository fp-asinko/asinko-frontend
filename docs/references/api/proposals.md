# Propuestas de cambios al contrato

> Lo que el front necesita y el contrato de la API no tiene. Cada propuesta se mockea en `src/mocks/` con esta forma exacta (ver [`api-integration.md`](../../ai-guidelines/api-integration.md)) y se le pasa al backend para implementarla. Cuando el backend la implementa y el front la adopta, sale de este archivo (queda en el historial de git) y pasa al snapshot del contrato.

**Actualizado el 2026-12-07** (P-061). La última respuesta del backend es la del 2026-11-25 ([`responses/2026-11-25-backend.md`](responses/2026-11-25-backend.md)). Lo implementado se adoptó (`specs/backend-answer-1125`) y salió de acá. Queda:

- **Nuevas, sin responder (2026-12-03):** el detalle de cada notificación (P-056) y avisar las actualizaciones de una tesis a quien respondió "¿Se cumple?" (P-057). Pasadas al backend en Jira MVP-350 (2026-12-06).
- **Nueva, sin responder (2026-12-06):** las preferencias de notificaciones (P-058), con la forma de MVP-211.
- **Nueva, sin responder (2026-12-07):** si sos miembro de cada grupo de la búsqueda (P-060), para "Unirse" en los resultados y en su columna derecha (`specs/search`). P-059 queda reservada para los anuncios de AdSense (`specs/adsense`, en pausa).
- **Nueva, sin responder (2026-12-07):** la arquitectura de las notificaciones (P-061): el catálogo de tipos, un solo punto para crearlos, agrupación, la cola de entregas para mails y push, y REST con polling hasta que lleguen los lives. Detalle en [`notifications.md`](notifications.md).
- **Nueva, sin responder (2026-12-12):** la descripción de cada grupo de la búsqueda (P-064), para mostrarlos como Reddit (`specs/search-groups`). P-063 queda para el límite de pedidos (rama `docs/rate-limit-proposal`).
- **Lo que hace el backend más adelante:** anuncios (P-031, con MVP-208 en el sprint MVP-7, ahora también entre los argumentos de una tesis) e historial de precios (P-046, con el plan pago de Twelve Data). Mockeados.
- **Espera una decisión de producto:** glosario (P-032, en backlog), "Abierto a" (P-026), las marcas por comunidad (P-023), la fórmula de `best` (P-014), cuánto dura el bloqueo del username de una cuenta borrada (hoy no vence) y el texto de los Términos para "18 años o más" (P-033).
- **Configuración de Supabase, avisa el backend:** la contraseña de 8 o más (P-033) y la recuperación de la contraseña con SMTP propio (P-050).
- **Del lado del front:** borrar la cuenta en Auth desde la app (P-036, punto 3), cuando haya spec.
- **Fase 3 del backend:** los logros (P-030) y los widgets de los grupos (P-028, P-029). En el front ya se ven, contra mocks.

**Verificado contra el deploy de `dev` el 2026-11-26** (`pnpm api:smoke` contra `https://asinko-app-web.vercel.app`): 15 de 15 en verde, solo lecturas, cada respuesta con el mismo esquema que usa el mock. Suma a lo de antes:

- una tesis del feed con el precio de su activo, las resueltas de su autor y su número (P-041, P-044, P-045, P-047);
- los activos con más tesis (P-040), `GET /assets?symbols=` (P-053) y `GET /communities?sort=members` (P-052);
- el slug viejo `BTC`, que responde la comunidad con su slug nuevo `btc`.

El smoke encontró una diferencia: en la actividad de un perfil, una tesis cualitativa trae `assetSymbol`, `targetPrice` y `targetDirection` en `null`. El front ya lo acepta.

Lo que necesita sesión está en [Por verificar con datos reales](#por-verificar-con-datos-reales).

## Adoptado por el front (sale de este archivo)

| Propuesta                       | Qué hizo el front                                                                                                  | Spec                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------- |
| P-001 menciones                 | Se muestran desde `entities` en posts y comentarios. El feed de lo que menciona algo no se hace (`overview.md`).   | `backend-answer-1013` |
| P-003 precios                   | La página del activo muestra el precio y la variación, "desactualizado" con su fecha, o "Sin datos de mercado".    | `backend-adoption`    |
| P-011 nombre visible            | El perfil se titula con él y se edita en "Editar perfil".                                                         | `profile-presentation` |
| P-012 contenido y comentarios   | La pestaña Posts usa `GET /users/{id}/content`; la pestaña Respuestas, `GET /users/{id}/comments`.               | `backend-adoption`    |
| P-013 imágenes                  | Subida por URL firmada (`POST /uploads/post-image`) e `imageAlt`.                                                  | `backend-answer-1013` |
| P-015 anuncios                  | Sin intercalado propio; el feed ignora los `kind` que no conoce, para cuando lleguen.                             | `backend-answer-1013` |
| P-016 post principal            | La columna "Tus intereses" muestra `topPost`.                                                                      | `backend-adoption`    |
| P-017 "lo seguís"               | Seguir / Siguiendo en cada fila de seguidores, seguidos y miembros, con su nombre visible.                        | `backend-answer-1020` |
| P-018 relacionadas              | Se mandan con `relatedCommunityIds` y se muestran como píldoras bajo el cuerpo; ya no van como menciones al final. | `backend-answer-1020` |
| P-019 a P-021, P-024 el perfil  | Titular, ciudad, links, banner, "Acerca de" de 2000 y la subida de foto y banner, contra el backend.             | `backend-answer-1020` |
| P-022 borradores                | Contra el backend, con sus relacionadas; se publican con `draftId`.                                                | `backend-answer-1020` |
| P-025 destacados                | La forma de `FeedItem` con `featuredAt`; también se destacan encuestas.                                           | `backend-answer-1020` |
| P-027 dónde publica             | "Participa en" contra el backend (cuenta también las tesis).                                                       | `backend-answer-1020` |
| Catálogo                        | Rutas y menciones con `.` y `/` (`BRK.B`, `XAU/USD`); la comunidad de un activo sale de `linkedCommunity`.       | `backend-answer-1020` |
| P-035 username libre            | Se pregunta mientras se escribe; sin distinguir mayúsculas.                                                        | `backend-answer-1125` |
| P-037 `displayName` al crear   | Registrarse es un solo `POST /users`.                                                                              | `backend-answer-1125` |
| P-038 borradores de tesis       | Contra el backend; se publican con `draftId`.                                                                      | `backend-answer-1125` |
| P-039 argumentos y updates      | `/updates` es `{ items }` (nuestro snapshot estaba mal); 2000 caracteres.                                          | `backend-answer-1125` |
| P-040 activos con más tesis     | La columna del formulario de tesis, contra el backend.                                                             | `backend-answer-1125` |
| P-041, P-044, P-045, P-047      | Logo, precio de hoy, resueltas del autor y número de la tesis; el acierto, "Insuficiente para calcular" bajo 5.   | `backend-answer-1125` |
| P-042 claim y razonamiento      | Opcionales en el formulario; sin claim, la apuesta es el título. Tope de 10 tesis en 24 horas.                    | `backend-answer-1125` |
| P-043 "¿Se cumple?"             | Contra el backend; una tesis cerrada mientras tanto se dice.                                                       | `backend-answer-1125` |
| P-048 límites de un grupo       | Los errores con `error.field` se dicen bajo su campo, al crear y al editar.                                        | `backend-answer-1125` |
| P-049 descripción al crear      | No se reprodujo en `dev` (2026-11-29, `#p049-test-group`): el `POST` con descripción, reglas y sitio guardó los tres, y siguen después del `PATCH` de la foto. |  `backend-answer-1125` |
| P-051 a P-053 "Tus intereses"   | Una página por sección, favoritos del backend, sugeridos por tamaño y precios en un pedido.                       | `backend-answer-1125` |
| Slugs de activo en minúscula    | Fixtures con `btc`, `brk-b`; menciones y páginas de activo por su símbolo, nunca por el slug.                      | `backend-answer-1125` |
| P-034 Explore vacío con sesión  | Lo corrigió el backend (era el filtro de idioma); el front no cambia.                                              | —                     |
| P-036 borrar una cuenta         | Implementado en el backend; el front no tiene "Borrar la cuenta" todavía.                                          | —                     |
| P-005 orden del feed            | Descartado por el backend (solo Following y Explore). El front no tenía Hot ni Top: no cambia nada.               | —                     |
| `GET /assets` paginado y huérfanas | Resueltos del lado del backend; el front no los usa todavía.                                                  | —                     |

## Pendientes, en orden de prioridad para el front

1. **P-026: "Abierto a"** y **P-023: marcas por comunidad.** Esperan la decisión de producto. Los valores y la forma de abajo son lo que el front ya tiene hecho contra mocks; si cambian, se ajusta el mock.
2. **`best` de los comentarios (P-014).** Espera la fórmula. El front ya manda `sort=best`.
3. **P-031: anuncios.** Forma aceptada (2026-11-25); el backend los implementa con MVP-208. También `ads` en `GET /theses/{id}/comments`, para cada lado, uno arriba y uno cada 10 argumentos (P-039).
4. **P-032: glosario.** En el backlog de producto. Mockeado.
5. **P-046: historial de precios.** Lo implementa el backend con el plan pago de Twelve Data.

### P-026: "Abierto a"

**Estado:** propuesta (2026-10-19), mockeada (un `PATCH /users` con `openTo` va al mock). **Backend, 2026-10-20:** lo define producto con el equipo, incluida la lista de valores.

**Endpoint:** `PATCH /api/v1/users/{userId}`, el `User` y el `Profile`.

**Motivo:** "Tengo interés en…", como LinkedIn (`specs/profile-showcase`): para qué está disponible la persona. Valores fijos, para traducirlos y, más adelante, filtrar por ellos.

**Cambio:** `"openTo": string[]` con valores de `QUESTIONS`, `COLLABORATIONS`, `MENTORING`, `AMAS`, `COMMISSIONED_ANALYSIS`, sin repetir; `[]` lo borra. `422 INVALID_OPEN_TO` con otro valor o repetido.

### P-023: Marcas por comunidad

**Estado:** propuesta (2026-10-19), mockeada. **Backend, 2026-10-20:** lo define producto con el equipo (quién define las marcas y si los moderadores las editan). El `Draft` ya trae `tag`. El nombre del campo en el `Community` probablemente no sea `tags` (Explore ya lo usa para los temas): el front lo cambia en el mapper cuando se confirme.

**Endpoint:** el recurso `Community` (`GET /communities`, `GET /communities/{slug}`) y `POST /posts`.

**Motivo:** "Añadir marca" al crear un post, como el flair de Reddit (`specs/drafts-tags`): cada comunidad tiene sus marcas ("Análisis", "Noticia", "Pregunta"…) y el post lleva una, opcional, que se ve junto al título. El `Post` ya tiene `tag` y `POST /posts` lo acepta, pero no hay de dónde sacar las marcas de cada comunidad.

**Cambio:**

- `"tags": string[]` en el `Community`: hasta 20, de 1 a 24 caracteres; `[]` si no tiene. Las definen sus moderadores (más adelante, con `PATCH /communities`); mientras tanto, del seed.
- `POST /posts` con un `tag` que no está en las de su comunidad: `422 INVALID_TAG`.

### P-031: Anuncios en el feed y en el detalle de un post

**Estado:** propuesta (2026-10-24), mockeada (`specs/ads`). Parte de lo que respondió el backend sobre P-015 el 2026-10-13: los anuncios vienen dentro del feed y el front no decide dónde van.

**Motivo:** el PO pidió volver a mostrar anuncios en los feeds y también en el detalle de un post, con piezas gráficas terminadas (traen su texto, su logo y sus avisos legales adentro, en tamaños distintos: 4:5, 1:1, 1,91:1 y banners de 970×250).

**Cambio:**

- **El `Ad`**: el de P-015, con el texto propio opcional y la imagen con su tamaño (para reservar el lugar, sin saltos al cargar) y su texto alternativo:

  ```json
  {
    "id": "uuid",
    "advertiser": { "name": "string", "logoUrl": "string | null" },
    "body": "string (hasta 280) | null",
    "url": "https://…",
    "image": { "url": "string", "width": 1200, "height": 1500, "alt": "string" } | null
  }
  ```

- **En el feed** (Explore, Following, `?community=` y `/users/{id}/content`): un ítem más de la lista, `{ "kind": "AD", "content": Ad }`, donde el backend lo ponga. El front lo dibuja ahí y no lo cuenta. El mock pone uno después de cada 10 ítems de cada página.
- **En el detalle**: `GET /posts/{id}/comments` (el árbol, sin `?q` ni `?limit`) suma `"ads": [{ "afterCommentId": "uuid | null", "ad": Ad }]`. `null` va debajo del post; si no, va después de ese comentario, en el orden de lectura y antes de sus respuestas. El backend elige las posiciones. El mock pone uno debajo del post y uno cada 10 comentarios, contando respuestas. La búsqueda (`?q=`) y la vista previa de una tarjeta (`?limit`) no traen `ads`.
- **El link**: solo `http(s)`. El front descarta otro esquema y abre el link en otra pestaña con `rel="sponsored"`.

### P-032: Glosario en el Home

**Estado:** propuesta (2026-10-25), mockeada (`specs/glossary`). Es contenido de la plataforma (`overview.md § Creados por la plataforma`).

**Motivo:** el PO pidió tarjetas de glosario en el Home, una cada 8 posts. Cada término tiene su grupo, su definición y un ejemplo. No se vota, no se comenta y no tiene página.

**Cambio:**

- **El `GlossaryTerm`:**

  ```json
  {
    "id": "uuid",
    "term": "string",
    "category": "string",
    "definition": "string",
    "example": "string | null"
  }
  ```

- **En el feed:** solo en el Home (`/feed/explore` sin `?community=` y `/feed/following`), un ítem más de la lista, `{ "kind": "GLOSSARY", "content": GlossaryTerm }`, donde el backend lo ponga, como los anuncios (P-031). El front lo dibuja ahí. El mock pone uno después de cada 8 posts de cada página, sin contar los anuncios, elegido al azar.

### `best` de los comentarios (P-014)

**Estado:** el backend acepta `sort=best` y por ahora responde cronológico; la fórmula está en definición.

**Propuesta del front** (decisión del PO, 2026-10-08), la de Hacker News: `score / (horas desde createdAt + 2) ^ 1,5`, de mayor a menor; un comentario nuevo y votado sube, y uno viejo baja de a poco. El mock la usa. Reddit usa el intervalo de Wilson sobre votos a favor y en contra por separado, y el contrato solo tiene `score`. Si el backend prefiere otra (o guardar votos a favor y en contra para usar Wilson), el front no cambia: solo manda `sort=best`.

## Pendientes del backend y bugs

### P-046: El historial de precios de un activo

**Estado:** propuesta (2026-11-05, `specs/thesis-chart`). Mockeada con `API_MOCKS=true` y `missing`; con `false` y sin el endpoint, la página de la tesis no muestra el gráfico.

**Motivo:** en la página de una tesis, un gráfico del precio desde que se publicó hasta hoy, con la entrada y el objetivo (pedido del PO, 2026-11-05). El contrato no tiene historial (E14): solo el precio de hoy.

**Cambio:** `GET /api/v1/assets/{symbol}/prices?from=<iso>&to=<iso>`, público.

```jsonc
{
  "symbol": "BTC",
  "interval": "HOUR", // "DAY" cuando 200 puntos por hora no alcanzan para el rango
  "items": [{ "at": "2026-10-13T00:00:00Z", "price": 83584.01 }],
}
```

- Ordenado del más viejo al más nuevo; como mucho unos 200 puntos, cada hora mientras entren (el backend elige el intervalo). El gráfico se ve como el de un broker, con su recorrido real, no un punto por día.
- Errores: `404 NOT_FOUND` si el activo no existe; `422 VALIDATION_ERROR` si las fechas son inválidas o `from` es posterior a `to`.

**Pregunta:** ¿Twelve Data da el historial con el plan actual, o hay que guardarlo nosotros día a día?

**Respuesta del 2026-11-25:** Twelve Data da el historial con el plan actual, pero el plan gratis no permite mostrarlo en público. Se implementa con esta forma cuando se contrate el plan pago, para el lanzamiento. Mantener el mock.

### P-050: Configurar Supabase para recuperar la contraseña

**Estado:** propuesta (2026-11-09; las opciones de SMTP, el 2026-11-21), `specs/password-recovery` (MVP-217). No es un endpoint de `asinko-app`: es configuración de Supabase Auth, a cargo de quien lo administra. Sin mock propio: el Supabase simulado (`src/mocks/auth.ts`) ya cubre el flujo.

**Motivo:** el front suma "Forgot your password?" con la API de Supabase Auth (`/recover`, `/verify`, `PUT /user`), desde el servidor como el login. Para que el mail llegue y el link funcione hace falta configurar tres cosas del proyecto.

**Cambio:**

1. **SMTP propio** (_Authentication → Emails → SMTP Settings_, _Enable custom SMTP_). **También hace falta en `dev`** (verificado el 2026-11-21): el servicio de mails que trae Supabase solo le escribe a los emails de los miembros de la organización de Supabase, con muy pocos mails por hora. A cualquier otra dirección, `POST /auth/v1/recover` responde `500 unexpected_failure` ("Error sending recovery email") y el front muestra "We couldn't reach Asinko". Dos formas de configurarlo:

   - **Opción A, un proveedor SMTP cualquiera** (SendGrid, Postmark, Brevo o el mail del dominio): se cargan en Supabase su host, puerto, usuario y contraseña, el remitente (por ejemplo `no-reply@<dominio>`) y el nombre "Asinko". Sirve si ya hay un proveedor contratado.
   - **Opción B, Resend** (recomendada si el proyecto ya vive en Vercel): se crea la cuenta de Resend, desde el Marketplace de Vercel o directo en resend.com, y se verifica el dominio del remitente con sus registros DNS (SPF y DKIM). Después, en Supabase:

     | Campo    | Valor                                                |
     | -------- | ---------------------------------------------------- |
     | Host     | `smtp.resend.com`                                    |
     | Port     | `465`                                                |
     | Username | `resend`                                             |
     | Password | una API key de Resend, solo con permiso de envío     |
     | Sender   | `no-reply@<dominio verificado>`, nombre "Asinko"     |

     Resend también figura entre las integraciones de Supabase, que carga estos datos sola. Si la cuenta se crea desde Vercel, la API key queda entre las variables del proyecto de Vercel; la que importa es la que se pega en Supabase, porque el mail lo manda Supabase, no el front. Mientras el dominio no esté verificado, los mails fallan.

   En las dos, la contraseña del SMTP o la API key vive solo en Supabase: nunca en este repo ni en un prompt (`security.md`).
2. **Plantilla "Reset password"** (_Authentication → Emails → Templates_), en inglés (PO, 2026-11-09). El link tiene que llevar el token hash a nuestra ruta, no el link por defecto de Supabase:

   ```html
   <h2>Reset your password</h2>
   <p>Someone asked to reset the password of your Asinko account. If it was you, choose a new one:</p>
   <p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a></p>
   <p>The link works for 1 hour. If you didn't ask for it, ignore this email: your password stays the same.</p>
   ```

   `{{ .RedirectTo }}` es `{origen}/auth/reset?next=…`, que manda el front. Por qué no el link por defecto: los filtros de mail abren los links antes que la persona, y el link por defecto gastaría el token (`specs/password-recovery/design.md § 1`).

3. **Redirect URLs** (_Authentication → URL Configuration_): `{dominio del front}/auth/reset`, lo mismo para las previews (`https://*-asinko.vercel.app/auth/reset` o el patrón que ya usan) y `http://localhost:3000/auth/reset` para probar en local.

**Se deja como está:** la duración del link (1 hora, el default; PO, 2026-11-09).

### P-054: Una tesis vencida sin precio de cierre pasa a `EXPIRED`

**Estado:** propuesta (2026-11-16). Sin mock: el front ya la muestra como vencida (`specs/thesis-resolution-vote` RV-01).

**Endpoint:** el worker que resuelve las tesis (`apps/worker/src/resolveThesis.mjs`); se ve en `GET /api/v1/theses/{id}` y en los listados.

**Motivo:** una tesis con `targetPrice` cuyo deadline pasó y que el worker no pudo resolver, porque no hay precio de cierre, sigue en `OPEN` sin límite. Hoy les pasa a los 61 activos con precios viejos. El front la mostraba abierta, con "¿Estás de acuerdo?" y la barra hacia el objetivo. Ahora la presenta como vencida, pero el backend sigue aceptando cancelarla, publicarle actualizaciones y votarla con Sí / No.

**Cambio:** al no poder resolverla en su deadline, el worker la pasa a `EXPIRED`. La próxima corrida reintenta las `OPEN` **o** `EXPIRED` con objetivo, y la resuelve cuando aparezca el precio. Con `EXPIRED`, cancelar, actualizar y Sí / No responden `409` como con cualquier tesis no abierta.

**Relacionado:** la votación de la comunidad (`resolution-vote`) sigue fuera del MVP. Si se retoma, va en P-055 (`specs/thesis-resolution-vote § 3`).

## Fase 3 del backend: solo visual en el front

Decisión del 2026-10-21: estas propuestas se implementan en el backend en una fase 3. Hasta entonces, el front las muestra con mocks (desarrollo y CI, `API_MOCKS=missing` o `true`): la forma de abajo es la que ya usa, y es lo que proponemos.

| Propuesta | Qué se ve en el front | Spec |
| --- | --- | --- |
| P-030 logros | La tarjeta "Logros" en la columna derecha del perfil y la página `/user/{username}/achievements`, con 16 logros en cuatro grupos | `profile-achievements` |
| P-028 widgets | Los widgets de un grupo en su columna derecha (Texto, Reglas, Botones, Comunidades, Imágenes y Calendario) y "Editar widgets" para sus moderadores | `community-widgets` |
| P-029 imágenes de un grupo | La subida de imágenes del widget de Imágenes | `community-widgets` |

### P-030: Logros del perfil

**Estado:** propuesta (2026-10-19), mockeada. **Fase 3 del backend** (2026-10-21).

**Endpoint:** `GET /api/v1/users/{userId}/achievements` (público).

**Motivo:** la vitrina de trofeos del perfil, como Reddit (`specs/profile-achievements`). Quién ganó qué tiene que decidirlo el backend: el front no ve todas las tesis, votos ni seguidores de una persona, y armarlo ahí sería compensar con lógica.

**Cambio:**

```jsonc
{
  "items": [
    { "code": "STREAK_3", "earnedAt": "2026-09-02T14:00:00Z", "level": null, "progress": null },
    { "code": "ANNIVERSARY", "earnedAt": "2026-10-01T00:00:00Z", "level": 1, "progress": null },
    // Solo con la sesión del dueño: los que faltan.
    { "code": "STREAK_5", "earnedAt": null, "level": null, "progress": { "current": 3, "target": 5 } },
  ],
}
```

- `code`, uno de 16:
  - tesis: `FIRST_THESIS`, `FIRST_CORRECT`, `STREAK_3`, `STREAK_5`, `STREAK_10` (acertadas seguidas), `RESOLVED_10` y `ACCURACY_70` (con 10 o más resueltas);
  - comunidad: `FIRST_POST`, `FIRST_COMMENT`, `POST_100_VOTES` (un post con 100 votos), `FOLLOWERS_100`, `GROUP_FOUNDER` y `GROUP_MODERATOR`;
  - antigüedad: `ANNIVERSARY` (`level` = años cumplidos, un solo ítem) y `FOUNDING_MEMBER` (se registró antes del lanzamiento: la fecha la define el backend);
  - `PROFILE_COMPLETE`: foto, titular, "Acerca de", ubicación, links, "Abierto a", banner y al menos un destacado.
- Un logro ganado no se pierde aunque después baje la racha o la precisión.
- `progress` en los que se miden (rachas, resueltas, votos del mejor post, seguidores, precisión en puntos, pasos del perfil); `null` en los de sí o no.
- Orden: los ganados del más nuevo al más viejo; después los que faltan, en el orden de la lista de arriba.
- Sin sesión o de otra persona: solo los ganados. Usuario inexistente, `404`.

### P-028: Widgets de un grupo

**Estado:** propuesta (2026-10-19), mockeada. **Fase 3 del backend** (2026-10-21).

**Endpoints:** `GET /api/v1/communities/{slug}/widgets` (público) y `PUT /api/v1/communities/{slug}/widgets` (solo moderadores).

**Motivo:** que un grupo se sienta como su página web (`specs/community-widgets`): el moderador arma la columna derecha con bloques, como los widgets de Reddit. "Detalles de la comunidad" va siempre primero y sale del `Community` (no es un widget).

**Cambio:**

```jsonc
// GET → { items: Widget[] }, en su orden
{ "id": "string", "type": "TEXT", "title": "Bienvenida", "body": "Markdown" }
{ "id": "…", "type": "RULES", "title": "Reglas", "rules": [{ "title": "…", "description": "…" }] }
{ "id": "…", "type": "BUTTONS", "title": "Links", "buttons": [{ "label": "Discord", "url": "https://…" }] }
{ "id": "…", "type": "COMMUNITIES", "title": "Relacionadas", "communities": [/* CommunitySummary + memberCount */] }
{ "id": "…", "type": "IMAGES", "title": "", "images": [{ "imageUrl": "…", "alt": "…", "linkUrl": null }] }
{ "id": "…", "type": "CALENDAR", "title": "Eventos", "events": [{ "title": "…", "startsAt": "ISO 8601", "endsAt": null, "allDay": false, "location": null, "url": null }] }
```

- `PUT` `{ userId, items: WidgetInput[] }` → `{ items: Widget[] }`: reemplaza la lista entera, en ese orden. `WidgetInput` es igual que `Widget`, con `id` opcional (sin él, es nuevo) y `communityIds: string[]` en lugar de `communities`.
- Límites:
  - hasta 20 widgets;
  - título de 1 a 50 caracteres (en Imágenes, opcional);
  - Texto: cuerpo de 1 a 5000 caracteres;
  - Reglas: de 1 a 15, título de hasta 100 y descripción de hasta 500;
  - Botones: de 1 a 10, texto de hasta 30;
  - Comunidades: de 1 a 10;
  - Imágenes: de 1 a 10, descripción de 1 a 300;
  - Eventos: de 1 a 20, título de hasta 100 y lugar de hasta 100.
- Un link de usuario (`url`, `linkUrl`) es `http(s)` o una ruta del sitio que empieza con `/` (nunca `//`).
- Errores:
  - `403 NOT_MODERATOR`, `403 USER_MISMATCH`;
  - `422 TOO_MANY_WIDGETS`;
  - `422 INVALID_WIDGET` con `index` (qué widget) y `field` (`title`, `body`, `rules`, `buttons`, `communityIds`, `images`, `events`, `type`), para que el front marque cuál.
- Una comunidad de la lista que ya no existe no viene en `communities`.

### P-029: Imágenes de un grupo

**Estado:** propuesta (2026-10-19), mockeada. **Fase 3 del backend** (2026-10-21). **Backend, 2026-10-22 (`dev`, handoff del 22/10):** existe `POST /uploads/community-image`, pero para el avatar y el banner de una comunidad: `{ userId, contentType, size }`, igual que `POST /uploads/avatar`, sin `communityId` ni control de moderador; la imagen se limpia y se achica recién al guardarla con `POST /communities` o `PATCH /communities/{slug}`. Para los widgets falta que el guardado de P-028 haga lo mismo con sus imágenes: la subida es la del backend desde `specs/community-create-images` (2026-11-16, ya no se mockea); el widget sigue mandando su `communityId`, que el backend ignora, y el guardado de sus imágenes espera a P-028.

**Endpoint:** `POST /api/v1/uploads/community-image` `{ userId, communityId, contentType, size }` → `{ uploadUrl, imageUrl, path }`.

**Motivo:** el widget de Imágenes (P-028). También sirve para el banner y el avatar del grupo cuando exista "Editar comunidad".

**Cambio:** el mismo flujo de URL firmada que `POST /uploads/post-image` (P-013): JPEG, PNG, WebP o GIF (nunca SVG), hasta 5 MB. Solo moderadores de esa comunidad (`403 NOT_MODERATOR`).

### P-056: Qué muestra una notificación

**Estado:** propuesta (2026-12-03), mockeada en algunas. En Jira MVP-350. Contra `dev` (2026-12-06), las notificaciones llegan sin `actor` ni `target`: la fila muestra las iniciales en vez de la foto y una actualización dice "una tesis que votaste" en vez de "su tesis de $BTC". (P-054 y P-055 están reservadas por `specs/thesis-resolution-vote`.)

**Endpoint:** `GET /api/v1/notifications` (y `GET /{id}`, `PUT /{id}/read`).

**Motivo:** el centro de notificaciones (`specs/notifications-center`). Hoy cada aviso trae ids y un username: la fila dice "@wolfy respondió a tu comentario", sin foto ni qué escribió. Además, un comentario en una tesis no dice su lado, y el front lo pide aparte con `GET /comments/{id}` para abrir la pestaña correcta.

**Cambio:** dos campos nuevos en cada ítem. El front ya los acepta, y funciona sin ellos:

```
"actor": { "username", "displayName": string|null, "avatarUrl": string|null } | null,   // quién lo hizo; null si nadie
"target": {
  "kind": "post"|"poll"|"thesis", "id": uuid,
  "title": string|null,          // del post, la encuesta o la tesis
  "assetSymbol": string|null,    // de la tesis
  "side": "PRO"|"CONTRA"|null,   // del comentario, si es un argumento
  "excerpt": string|null         // el comienzo del comentario, sin Markdown (~140)
} | null                          // null si se borró
```

### P-057: `THESIS_UPDATE` también a quien respondió "¿Se cumple?"

**Estado:** propuesta (2026-12-03). En Jira MVP-350.

**Endpoint:** `POST /api/v1/theses/{id}/updates` (el aviso que genera).

**Motivo:** hoy lo reciben quienes votaron la tesis con las flechas. Quien respondió Sí o No (P-043) es el más interesado en lo que pase y no se entera.

**Cambio:** avisar a la unión de los dos grupos, una vez por persona y nunca al autor. Con las mismas exclusiones que `COMMENT_REPLY` (cuentas borradas y bloqueos), que hoy este aviso no aplica.

### P-058: Preferencias de notificaciones

**Estado:** propuesta (2026-12-06), mockeada y comentada en Jira MVP-211. Es la forma de MVP-211 (backend, sprint MVP-6), con las decisiones de producto del 2026-10-23.

**Endpoint:** `GET` y `PATCH /api/v1/users/{userId}/notification-preferences` (nuevos). Solo el dueño: otro `userId` → `403 USER_MISMATCH`.

**Motivo:** las preferencias en el panel de notificaciones (`specs/notification-settings`, MVP-212). Cada persona apaga un tipo de aviso en la app o por email, por separado.

**Cambio:**

```
GET   → 200 { "preferences": [ { "type": "COMMENT_REPLY", "inApp": true, "email": true }, … ] }

PATCH  body { "type": "MENTION", "inApp": false }     // un tipo; "inApp", "email" o los dos
      → 200 { "preferences": [ … ] }                   // todas, ya guardadas
      → 422 VALIDATION_ERROR si el tipo no existe o no trae ningún canal
```

- `type` con los nombres de los avisos: `COMMENT_REPLY`, `MENTION`, `THESIS_UPDATE`, `THESIS_RESOLVED`, `PRICE_ALERT_TRIGGERED`. Los que se sumen (MVP-213) entran en la lista; el front ignora los que no conoce.
- Un tipo que nunca se tocó vuelve con los dos canales en `true` (todo prendido por defecto, MVP-211). La lista trae siempre todos.
- Con `inApp: false` el aviso de ese tipo **no se crea**; con `email: false`, no se manda el mail (MVP-147).
- Un tipo por `PATCH`: el front guarda cada interruptor al tocarlo, y dos cambios seguidos no se pisan.
- Por ahora el front muestra solo "En la app"; `email` ya va en la forma para que MVP-147 no cambie el contrato.

### P-060: `viewerMembership` en los grupos de la búsqueda

**Estado:** propuesta (2026-12-07), mockeada. Pasada al backend en Jira MVP-193 (2026-12-07).

**Endpoint:** `GET /api/v1/search` (MVP-193), arreglo `communities`.

**Motivo:** en los resultados, un grupo se puede unir ahí mismo con "Unirse" (`specs/search` SR-18), como en las tarjetas del feed. Sin saber si ya sos miembro, a un miembro le saldría "Unirse". Lo usan dos lugares de la página de resultados (`/search`, `/buscar`, `/busca`):

- **Las filas del centro:** la pestaña Grupos, de a 20 con `type=community`, y en mobile la sección Grupos de Todo.
- **La columna derecha** (desde 1024 px, como Reddit, PO 2026-12-07): una tarjeta con hasta 5 grupos y 5 personas que coinciden, cada grupo con "Unirse" y "Ver más" a su pestaña. Sale de la vista previa (`GET /search?q=` sin `type`), que ya trae grupos y personas: no hace falta un endpoint nuevo, solo este campo.

**Cambio:** cada grupo suma `viewerMembership`, como en `GET /communities/{slug}`:

```
"communities": [{ "id", "slug", "name", "type", "avatarUrl", "memberCount",
                  "viewerMembership": "MEMBER" | "MODERATOR" | "PRINCIPAL_MODERATOR" | null }]
```

- `null` sin sesión o si no sos miembro.
- Mientras el backend no lo mande, el front no muestra "Unirse" ni en las filas ni en la columna derecha: no sabe si sos miembro.
- Las personas no necesitan nada nuevo: la columna muestra su nombre, su @usuario y su precisión, que ya vienen.

### P-061: Arquitectura de las notificaciones

**Estado:** propuesta (2026-12-07). Documento completo en [`notifications.md`](notifications.md).

**Endpoint:** `GET /api/v1/notifications` y `GET /api/v1/notifications/unread-count` (cambios chicos). El resto es interno del backend: cómo se crean y cómo se entregan.

**Motivo:** vienen tres tipos de aviso nuevos (MVP-213), los mails (MVP-147), las preferencias (MVP-211) y el push de mobile (MVP-262). Hoy cada productor escribe en `notifications` a su manera (`THESIS_UPDATE` no aplica las exclusiones de bloqueos y cuentas borradas), y no hay agrupación ni cola de envíos.

**Cambio:**

- **Un solo `notify()`** para la API y el worker: exclusiones, preferencias (`inApp: false` no crea el aviso), agrupación y entregas, en la misma transacción que la acción.
- **Modelo:** `actorId`, `targetType` y `targetId` (la base de P-056), `groupKey`, `count`, `lastActorIds` y `updatedAt`.
- **Agrupación:** mientras un aviso no se lee, los iguales suman a ese (`count`), no crean otro.
- **Cola de entregas** (`notification_deliveries`) que procesa el worker: mails, push web y push mobile, con reintentos y fuera de la request.
- **Comunicación con los clientes:** se sigue con REST. Para el MVP, polling con `ETag` en `unread-count` (`304` si no cambió). El tiempo real (SSE desde un servicio propio) se decide con los lives (fase 3), para lives y avisos juntos.
- **Catálogo de tipos** con quién recibe cada uno, qué lo crea, si agrupa, a dónde lleva y su grupo en las preferencias, incluidos los nombres propuestos para MVP-213: `NEW_FOLLOWER`, `CONTENT_MILESTONE` y `DIRECT_MESSAGE`.

### P-062: Límites de la búsqueda contra el abuso

**Estado:** propuesta (2026-12-09). Sale de la revisión de seguridad de la búsqueda antes de cerrar `specs/search`.

**Endpoint:** `GET /api/v1/search` (MVP-193).

**Motivo:** la búsqueda es pública, sin sesión, y el panel la llama mientras se escribe. Es el endpoint más barato de llamar y de los más caros de responder: cualquiera puede pedirle a la base búsquedas lentas en un loop. El front ya valida lo suyo (texto de hasta 100 caracteres sin caracteres de control, cursor con formato, una pausa de 200 ms entre teclas), pero una llamada directa al backend no pasa por ahí.

**Cambio** (nada cambia en la respuesta; son límites del lado del backend):

- **Escapar los comodines.** Si la coincidencia usa `LIKE`/`ILIKE`, `%`, `_` y `\` en `q` se escapan: hoy `q=%%%%` o `q=____` podrían forzar recorridos completos. Se buscan como texto.
- **Largo máximo de `q`: 100 caracteres**, como el front. Lo que sobra se recorta (sin error, como el resto de lo inválido).
- **Tope del offset del cursor** en `asset`, `community` y `user` (por ejemplo, 1.000 resultados: 50 páginas). El cursor es un offset: uno fabricado con un número enorme hace que la base cuente filas hasta ahí. Pasado el tope, `nextCursor: null`.
- **Índices para "contiene"** (por ejemplo `pg_trgm` sobre símbolo, nombre, slug y username) si todavía no los hay: sin ellos, cada búsqueda recorre las tablas completas.
- **Límite de pedidos (a decidir con el front).** Hoy todos los pedidos llegan desde el servidor del front, así que el backend ve una sola IP. Dos caminos: el front limita en su borde (firewall de Vercel sobre la búsqueda y sus actions), o el front reenvía la IP real del usuario en un header firmado y el backend limita por ella, con `429 RATE_LIMITED` y `retryAfter`. El front ya traduce ese `429`.

### P-064: `description` en los grupos de la búsqueda

**Estado:** propuesta (2026-12-12), mockeada con `API_MOCKS=true`. `specs/search-groups` (MVP-414).

**Endpoint:** `GET /api/v1/search` (MVP-193), arreglo `communities`, con `type=community` y sin `type`.

**Motivo:** los grupos de los resultados se muestran como las comunidades de la búsqueda de Reddit, con su descripción debajo del nombre (PO, 2026-12-12): completa en la pestaña Grupos y cortada a dos líneas en la columna derecha y en Todo. Sin ella, para saber de qué se trata un grupo hay que abrirlo. El front no la pide grupo por grupo a `GET /communities/{slug}`: serían hasta 20 pedidos más por página.

**Cambio:** cada grupo suma `description`, el mismo valor que `GET /communities/{slug}`:

```
"communities": [{ "id", "slug", "name", "type", "avatarUrl", "memberCount",
                  "description": string | null }]
```

- `null` si el grupo no tiene. El front la muestra como texto plano (sin Markdown ni links) y la corta en pantalla: no hace falta recortarla en el backend.
- Mientras el backend no la mande, la fila sale sin descripción: contra `dev` no se ve, porque un mock no conoce la de un grupo real.

## Por verificar con datos reales

Lo que necesita sesión, contra `dev` con una cuenta de prueba (la lista del backend del 2026-11-25):

- [x] `GET /usernames/{username}` sin distinguir mayúsculas: `maria`, `Maria` y `MARIA` dan ocupado, y el propio en otra capitalización, libre (2026-11-29);
- [x] guardar y publicar un borrador de tesis con `draftId`: se publica y sale de Borradores (2026-11-27);
- [x] publicar una tesis sin claim ni razonamiento: se ve en el perfil, el feed, su página y la actividad (`title: null`) (2026-11-29). La 11ª del día se probó solo contra el mock, para no dejar 11 tesis en `dev`;
- [x] responder, cambiar y quitar "¿Se cumple?": `PUT` y `DELETE /agreement`, con los conteos al recargar (2026-11-29);
- [x] registrarse con nombre visible en un solo `POST /users`: `@signup_check_1130` quedó titulado "Signup Check" (2026-11-30);
- [x] notificaciones con dos cuentas: una mención en un comentario y la actualización de una tesis votada con las flechas llegan a la campana y abren su lugar (2026-12-06; la respuesta a un comentario, el 2026-12-03);
- [x] `following` propio con favoritos primero, `onboarding/suggestions?users=0` (8 grupos) y `GET /assets?symbols=` con los precios de la columna (2026-11-29).

## Formato de una propuesta

```
### P-NNN: Título corto
**Estado:** propuesta | acordada | implementada
**Endpoint:** MÉTODO /api/v1/...
**Motivo:** qué vista o flujo del front lo necesita.
**Cambio:** forma exacta (campos nuevos, request, response, errores).
```
