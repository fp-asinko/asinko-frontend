# Propuestas de cambios al contrato

> Lo que el front necesita y el contrato de la API no tiene. Cada propuesta se mockea en `src/mocks/` con esta forma exacta (ver [`api-integration.md`](../../ai-guidelines/api-integration.md)) y se le pasa al backend para implementarla. Cuando el backend la implementa y el front la adopta, sale de este archivo (queda en el historial de git) y pasa al snapshot del contrato.

**Actualizado el 2026-12-23** (respuesta del 2026-12-23, [`responses/2026-12-23-backend.md`](responses/2026-12-23-backend.md)): implementó `best` con el intervalo de Wilson (P-014), el slug en CamelCase (P-068) y los widgets de un grupo con sus imágenes (P-028, P-029), y el front las adoptó (`specs/backend-answer-1223`); salieron de acá. La respuesta del front está en [`respuesta-2026-12-23.md`](respuesta-2026-12-23.md). La anterior, del 2026-12-15 ([`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md)): implementó P-060, P-062, P-063, P-064 y P-065, y el front ya las adoptó. P-062 no pedía nada al front; P-063, los headers del límite de pedidos, la adopta `specs/rate-limit-ip` (`README.md § Convenciones`); P-060, P-064 y P-065, `specs/backend-answer-1215`, que también saca `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED` (segunda parte de la respuesta). La respuesta del front está en [`respuesta-2026-12-15.md`](respuesta-2026-12-15.md). La anterior, del 2026-12-10 ([`responses/2026-12-10-backend.md`](responses/2026-12-10-backend.md)): el detalle de cada notificación (P-056, P-057), las preferencias (P-058) y la arquitectura (P-061, con A1–A7) se adoptaron (`specs/backend-answer-1210`) y salieron de acá. Queda:

- **Reservada:** P-059, para los anuncios de AdSense (`specs/adsense`, en pausa).
- **Lo que hace el backend más adelante:** anuncios (P-031, con MVP-208 en el sprint MVP-7, ahora también entre los argumentos de una tesis) e historial de precios (P-046, con el plan pago de Twelve Data). Mockeados.
- **Espera una decisión de producto:** glosario (P-032, en backlog), "Abierto a" (P-026), las marcas por comunidad (P-023), cuánto dura el bloqueo del username de una cuenta borrada (hoy no vence) y el texto de los Términos para "18 años o más" (P-033).
- **Configuración de Supabase, avisa el backend:** la contraseña de 8 o más (P-033) y la recuperación de la contraseña con SMTP propio (P-050).
- **Del lado del front:** borrar la cuenta en Auth desde la app (P-036, punto 3), cuando haya spec.
- **Fase 3 del backend:** los logros (P-030). En el front ya se ven, contra mocks. Los widgets (P-028, P-029) los implementó el 2026-12-23.

**Verificado contra el deploy de `dev` el 2026-12-23** (`pnpm api:smoke`): 19 de 19 en verde, con `sort=best` en los comentarios y cada widget de `#Macro` validado con el esquema del editor.

**Antes, el 2026-11-26** (`pnpm api:smoke` contra `https://asinko-app-web.vercel.app`): 15 de 15 en verde, solo lecturas, cada respuesta con el mismo esquema que usa el mock. Suma a lo de antes:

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
| P-054 tesis vencida sin precio  | `EXPIRED` se ve "Esperando resultado" y su autor no ve el formulario de actualizaciones; el `409 THESIS_NOT_OPEN` se dice. | `backend-answer-1210` |
| P-056, P-057 qué muestra un aviso | `actor`, `target`, `actors`, `count` y `updatedAt` del backend: ya no se pide el lado de un comentario; el título, solo el de un Thought. Agrupados y los tres tipos nuevos (A2, A5, A6). | `backend-answer-1210` |
| P-058 preferencias              | Contra el backend: las filas son los tipos que manda (6 desde el 2026-12-15); solo "En la app" hasta los mails (fase C).                                         | `backend-answer-1210` |
| P-061 arquitectura              | Aceptada con A1–A7 ([`notifications.md`](notifications.md)). El contador con `ETag` (A3) va en una spec aparte.     | `backend-answer-1210` |
| P-060 miembro en la búsqueda    | "Unirse" en los grupos de los resultados solo si no sos miembro, con el campo obligatorio.                      | `backend-answer-1215` |
| P-062 límites de la búsqueda    | Nada que cambiar en el front.                                                                                      | —                     |
| P-063 límite de pedidos         | `X-Asinko-Front-Key` y `X-Asinko-Client-IP` en cada pedido; `API_FRONT_KEY` obligatoria en producción.             | `rate-limit-ip`       |
| P-064 descripción en la búsqueda | Contra el backend, obligatoria (puede ser `null`).                                                                | `backend-answer-1215` |
| P-065 temas en el idioma        | `GET /interests?locale=`: el nombre del backend reemplaza nuestra traducción por `slug`.                          | `backend-answer-1215` |
| Slugs de activo en minúscula    | Fixtures con `btc`, `brk-b`; menciones y páginas de activo por su símbolo, nunca por el slug.                      | `backend-answer-1125` |
| P-014 `best`                    | El backend lo ordena con el intervalo de Wilson; el front ya mandaba `sort=best`. Su orden por defecto es `top`.   | `backend-answer-1223` |
| P-068 slug en CamelCase         | Crear un grupo sugiere `GroupOne`, con alternativas sin guion; los grupos con guion siguen funcionando.            | `backend-answer-1223` |
| P-028, P-029 widgets            | Contra el backend, con `updatedAt` / `ifUpdatedAt`: si otro moderador guardó antes, el editor lo dice con Recargar. | `backend-answer-1223` |
| P-034 Explore vacío con sesión  | Lo corrigió el backend (era el filtro de idioma); el front no cambia.                                              | —                     |
| P-036 borrar una cuenta         | Implementado en el backend; el front no tiene "Borrar la cuenta" todavía.                                          | —                     |
| P-005 orden del feed            | Descartado por el backend (solo Following y Explore). El front no tenía Hot ni Top: no cambia nada.               | —                     |
| `GET /assets` paginado y huérfanas | Resueltos del lado del backend; el front no los usa todavía.                                                  | —                     |

## Pendientes, en orden de prioridad para el front

1. **P-026: "Abierto a".** Producto la quiere (PO, 2026-12-24) con los cinco valores de abajo, tal como el front la tiene contra mocks. Va en la próxima respuesta al backend.
2. **P-023: marcas por comunidad.** Espera la decisión de producto. La forma de abajo es lo que el front ya tiene hecho contra mocks; si cambia, se ajusta el mock.
3. **P-031: anuncios.** Forma aceptada (2026-11-25); el backend los implementa con MVP-208. También `ads` en `GET /theses/{id}/comments`, para cada lado, uno arriba y uno cada 10 argumentos (P-039).
4. **P-032: glosario.** En el backlog de producto. Mockeado.
5. **P-046: historial de precios.** Lo implementa el backend con el plan pago de Twelve Data.
6. **P-069: banners a 2400×480.** Nueva (2026-12-22), mandada con [`respuesta-2026-12-23.md`](respuesta-2026-12-23.md) § 6.
7. **P-070: lista de espera de Season Tokens.** Nueva (2026-12-23), mockeada. Va en la próxima respuesta al backend.
8. **P-071: founders.** Nueva (2026-12-23), mockeada (`specs/founder-badge`). Va en la próxima respuesta.

### P-071: Founders

**Estado:** propuesta (2026-12-23), mockeada encima de la respuesta real del perfil (`specs/founder-badge`).

**Endpoint:** `GET /api/v1/profiles/{identifier}`.

**Motivo:** al salir la app hay perfiles **founders**, la cohorte fundadora. Su perfil lo muestra con el punto azul del logo al lado del nombre y la frase "This member was part of the founding cohort". Es una marca fija: no se pide ni se pierde.

**Cambio:**

- `"isFounder": boolean` en el `Profile`. `true` para la cohorte fundadora; `false` para el resto.
- Lo marca el backend (una columna que se pone a mano o con un script para la cohorte). No hay endpoint para cambiarlo desde el front.
- Distinto de `badgeStatus`, que es una credencial (verificado, institucional): un founder puede tener las dos cosas.
- **Pregunta:** ¿también puede venir en el `UserSummary` (autores de posts y comentarios)? El front no lo usa todavía, pero mostrar el punto en las tarjetas lo va a necesitar.

### P-069: Banners a 2400×480

**Estado:** propuesta (2026-12-22), mandada el 2026-12-23. Sin mock: no cambia ningún endpoint.

**Endpoints:** la subida del banner de un perfil y de un grupo (`POST /uploads/...`, el procesado de `profile-images.ts` en `asinko-app`).

**Motivo:** el front recorta el banner en 5:1 y lo manda en 2400×480 (`specs/edit-group-preview`). El backend lo achica a 1500×300, y la cabecera de escritorio (1080×216, 2160×432 en retina) lo estira un 44 %: se ve borroso.

**Cambio:** el tamaño máximo del banner, de perfil y de grupo, pasa de 1500×375 a 2400×480. `fit: "inside"` y `withoutEnlargement: true` no cambian. El detalle está en [`respuesta-2026-12-23.md`](respuesta-2026-12-23.md) § 6.

### P-070: Lista de espera de Season Tokens

**Estado:** propuesta (2026-12-23), mockeada (`src/mocks/waitlists.ts`).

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

### P-026: "Abierto a"

**Estado:** propuesta (2026-10-19), mockeada (un `PATCH /users` con `openTo` va al mock). **Backend, 2026-10-20:** lo define producto con el equipo, incluida la lista de valores. **PO, 2026-12-24:** se queda, con los cinco valores de abajo: es la tarjeta "Abierto a" del perfil (píldoras grises debajo de la presentación) y la sección de "Editar perfil". Va en la próxima respuesta al backend.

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

## Fase 3 del backend: solo visual en el front

Decisión del 2026-10-21: estas propuestas se implementan en el backend en una fase 3. Hasta entonces, el front las muestra con mocks (desarrollo y CI, `API_MOCKS=missing` o `true`): la forma de abajo es la que ya usa, y es lo que proponemos.

| Propuesta | Qué se ve en el front | Spec |
| --- | --- | --- |
| P-030 logros | La tarjeta "Logros" en la columna derecha del perfil y la página `/user/{username}/achievements`, con 16 logros en cuatro grupos | `profile-achievements` |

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
