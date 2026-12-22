# Propuestas de cambios al contrato

> Lo que el front necesita y el contrato de la API no tiene. Cada propuesta se mockea en `src/mocks/` con esta forma exacta (ver [`api-integration.md`](../../ai-guidelines/api-integration.md)) y se le pasa al backend para implementarla. Cuando el backend la implementa y el front la adopta, sale de este archivo (queda en el historial de git) y pasa al snapshot del contrato.

**Actualizado el 2026-12-17** (respuesta del 2026-12-15, [`responses/2026-12-15-backend.md`](responses/2026-12-15-backend.md)): implementó P-060, P-062, P-063, P-064 y P-065, y el front ya las adoptó. P-062 no pedía nada al front; P-063, los headers del límite de pedidos, la adopta `specs/rate-limit-ip` (`README.md § Convenciones`); P-060, P-064 y P-065, `specs/backend-answer-1215`, que también saca `THESIS_UPDATE` y `FOLLOWED_THESIS_RESOLVED` (segunda parte de la respuesta). La respuesta del front está en [`respuesta-2026-12-15.md`](respuesta-2026-12-15.md). La anterior, del 2026-12-10 ([`responses/2026-12-10-backend.md`](responses/2026-12-10-backend.md)): el detalle de cada notificación (P-056, P-057), las preferencias (P-058) y la arquitectura (P-061, con A1–A7) se adoptaron (`specs/backend-answer-1210`) y salieron de acá. Queda:

- **Nueva, sin mandar:** P-068, el slug de un grupo en CamelCase (2026-12-19).
- **Reservada:** P-059, para los anuncios de AdSense (`specs/adsense`, en pausa).
- **Lo que hace el backend más adelante:** anuncios (P-031, con MVP-208 en el sprint MVP-7, ahora también entre los argumentos de una tesis) e historial de precios (P-046, con el plan pago de Twelve Data). Mockeados.
- **Espera una decisión de producto:** glosario (P-032, en backlog), "Abierto a" (P-026), las marcas por comunidad (P-023), la fórmula de `best` (P-014), cuánto dura el bloqueo del username de una cuenta borrada (hoy no vence) y el texto de los Términos para "18 años o más" (P-033).
- **Configuración de Supabase, avisa el backend:** la contraseña de 8 o más (P-033) y la recuperación de la contraseña con SMTP propio (P-050).
- **Del lado del front:** borrar la cuenta en Auth desde la app (P-036, punto 3), cuando haya spec.
- **Fase 3 del backend:** los logros (P-030) y los widgets de los grupos (P-028, P-029). En el front ya se ven, contra mocks. P-028 suma el 2026-12-21 lo que necesita el backend para construirlo: rutas, tabla, forma, orden, validaciones, conflicto entre moderadores y preguntas.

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
| P-034 Explore vacío con sesión  | Lo corrigió el backend (era el filtro de idioma); el front no cambia.                                              | —                     |
| P-036 borrar una cuenta         | Implementado en el backend; el front no tiene "Borrar la cuenta" todavía.                                          | —                     |
| P-005 orden del feed            | Descartado por el backend (solo Following y Explore). El front no tenía Hot ni Top: no cambia nada.               | —                     |
| `GET /assets` paginado y huérfanas | Resueltos del lado del backend; el front no los usa todavía.                                                  | —                     |

## Pendientes, en orden de prioridad para el front

1. **P-068: el slug de un grupo en CamelCase.** Nueva (2026-12-19), para mandar.
2. **P-028: widgets de un grupo.** Ampliada el 2026-12-21 con lo que necesita el backend para construirla: rutas, tabla, cómo viene, orden, validaciones y preguntas ([ver abajo](#p-028-widgets-de-un-grupo)). Para mandar.
3. **P-026: "Abierto a"** y **P-023: marcas por comunidad.** Esperan la decisión de producto. Los valores y la forma de abajo son lo que el front ya tiene hecho contra mocks; si cambian, se ajusta el mock.
4. **`best` de los comentarios (P-014).** Espera la fórmula. El front ya manda `sort=best`.
5. **P-031: anuncios.** Forma aceptada (2026-11-25); el backend los implementa con MVP-208. También `ads` en `GET /theses/{id}/comments`, para cada lado, uno arriba y uno cada 10 argumentos (P-039).
6. **P-032: glosario.** En el backlog de producto. Mockeado.
7. **P-046: historial de precios.** Lo implementa el backend con el plan pago de Twelve Data.

### P-068: El slug de un grupo en CamelCase

**Estado:** propuesta (2026-12-19, Juan). Sin mock todavía: el formulario de crear grupo (`specs/community-create`) cambia con su propia spec cuando el backend la acepte.

**Endpoints:** `POST /api/v1/communities`, `PATCH /api/v1/communities/{slug}` (cambiar el slug) y `GET /api/v1/communities/{slug}` (E02). También las menciones `#` (`entities`) y la búsqueda.

**Motivo:** hoy un grupo se crea con un slug en minúsculas con guiones (`group-one`, P-048). Proponemos CamelCase (`GroupOne`): se lee mejor como `#GroupOne` dentro de un texto, sin separadores. El nombre del grupo ("Group One") no cambia: sigue siendo libre.

**Cambio:**

1. **Formato** al crear y al cambiar el slug: de 3 a 30 caracteres, solo letras (`A-Z`, `a-z`) y dígitos, empezando con una letra: `^[A-Za-z][A-Za-z0-9]{2,29}$`. Sin guiones ni guiones bajos. Las mayúsculas no son obligatorias (no hay forma de validar dónde empieza una palabra): el formulario sugiere el CamelCase a partir del nombre ("Group One" → `GroupOne`). Otro formato: `422 INVALID_SLUG` con `error.field: "slug"`, como hoy.
2. **Se guarda como se escribió y se compara sin distinguir mayúsculas,** como los usernames desde el 2026-11-25:
   - `slug` devuelve lo que eligió quien lo creó (`GroupOne`), y el front lo muestra así (`#GroupOne`, el título de la página, los links).
   - Si existe `GroupOne`, crear `groupone` o `GROUPONE` da `409 SLUG_TAKEN`. Lo mismo con un slug reservado en `SlugHistory`.
   - `GET /communities/groupone` resuelve `GroupOne` y trae el `slug` con sus mayúsculas, así el front lleva a la URL de siempre (`/hub/GroupOne`).
   - Una mención `#groupone` en un texto resuelve el mismo grupo.
3. **Cambiar solo las mayúsculas** de su propio slug (`Groupone` → `GroupOne`) se permite y no cuenta como un cambio de slug: no reserva el viejo en `SlugHistory` ni toca `slugChangedAt`.
4. **Los grupos que ya existen conservan su slug** (`meme-stocks`, `trading-on-chain`), como con P-048. La regla nueva rige al crear un grupo o al cambiarle el slug.
5. **Fuera de esto:** los grupos de los activos (`btc`, `brk-b`) y los canales personales (su slug es el username). Los crea el sistema y no pasan por esta validación.

**Preguntas para el backend:**

- ¿Hoy la búsqueda (`search`) y la resolución de `#` en `entities` ya comparan el slug sin distinguir mayúsculas, o hace falta un índice nuevo (por ejemplo, sobre `lower(slug)`)?
- ¿Algún slug de un grupo que ya existe chocaría con otro al compararlos sin mayúsculas? Hoy son todos en minúscula, así que no debería.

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

#### Lo que necesita el backend para construirlo (2026-12-21)

El front ya tiene todo contra mocks: la columna del grupo, el desplegable "Acerca de la comunidad" en mobile, el editor con arrastre y los seis tipos (`specs/community-widgets`). Esto es lo que hace falta del lado del backend para apagar el mock sin tocar el front.

**1. Rutas**

| Método | Ruta | Quién | Qué hace |
| --- | --- | --- | --- |
| `GET` | `/api/v1/communities/{slug}/widgets` | Público, con o sin sesión | La lista, en su orden. La piden la página del grupo y el detalle de un post del grupo |
| `PUT` | `/api/v1/communities/{slug}/widgets` | `MODERATOR` o `PRINCIPAL_MODERATOR` del grupo | Reemplaza la lista entera |
| `POST` | `/api/v1/uploads/community-image` | Moderador del grupo | La subida de una imagen del widget de Imágenes (P-029) |

- **Sin rutas por widget** (`POST`, `PATCH` o `DELETE` de uno). El editor guarda todo junto con un solo botón, y así el orden y los cambios se aplican de una vez: nunca queda una lista a medio guardar.
- El slug se resuelve como en `GET /communities/{slug}`: sin distinguir mayúsculas, y con el slug viejo de un activo (`BTC`) respondiendo el nuevo. Un grupo que no existe da `404 NOT_FOUND`.

**2. Qué guardar**

Proponemos una tabla `CommunityWidget`:

| Campo | Tipo | Nota |
| --- | --- | --- |
| `id` | uuid | Estable: un widget que sigue en la lista conserva su `id` después de un `PUT` |
| `communityId` | uuid, FK | `ON DELETE CASCADE`: si se borra el grupo, se van sus widgets |
| `position` | int | 0, 1, 2… según el orden del `PUT`. Único por grupo |
| `type` | enum | `TEXT`, `RULES`, `BUTTONS`, `COMMUNITIES`, `IMAGES` o `CALENDAR` |
| `title` | text | |
| `data` | jsonb | Lo propio de cada tipo, con la forma del `PUT`: `body`, `rules`, `buttons`, `communityIds`, `images` o `events` |
| `createdAt`, `updatedAt` | timestamptz | |
| `updatedById` | uuid | Quién lo cambió por última vez. Sirve para un registro de moderación más adelante |

- Las comunidades de un widget de Comunidades se guardan **por id** (`communityIds`) y se resuelven al leer. Así un cambio de nombre o de avatar se ve solo.
- El cuerpo de Texto se guarda como **Markdown crudo**: el front lo dibuja con la misma lista blanca que los posts (`security.md § 1`). El backend nunca lo convierte a HTML.
- **Detalles de la comunidad no es un widget**: sale del `Community` (nombre, descripción, reglas en texto, sitio, creado, miembros). No se guarda acá.

**3. Cómo viene**

- `GET` → `{ items: Widget[] }` ordenado por `position`, con la forma de arriba. Un grupo sin widgets da `{ items: [] }`, no un `404`.
- **Comunidades:** cada una viene resuelta como `CommunitySummary` (con `avatarUrl` y `viewerMembership` del que mira, igual que en el resto de la API) más `memberCount`. El front necesita `viewerMembership` para mostrar **Unirse** o **Unido** en cada fila. Las borradas no vienen.
- **Imágenes:** `imageUrl` es la URL final del storage, del mismo dominio que las imágenes de los posts (el front lo tiene permitido en `remotePatterns`).
- **Calendario:**
  - Fechas en ISO 8601 UTC.
  - Un evento de todo el día (`allDay: true`) viaja como la medianoche UTC de esa fecha (`2026-12-30T00:00:00.000Z`). El front muestra solo la fecha y no la corre de zona horaria.
  - El backend devuelve todos los eventos guardados. El front filtra los que ya pasaron y muestra los próximos 5.
- El `PUT` responde la lista guardada, con la misma forma que el `GET`: los `id` nuevos ya asignados y las comunidades resueltas.

**4. El orden**

- **El orden es el del array del `PUT`**: el backend guarda `position` según el índice. El front lo arma arrastrando o con Subir y Bajar (CW-09).
- **Detalles de la comunidad va siempre primero** y no se mueve: lo pone el front, no viene en la lista.
- **Un grupo nuevo arranca sin widgets.** No hace falta crear ninguno al hacer `POST /communities`. Al agregar uno, el editor lo pone al final.
- **Orden sugerido**, que el editor puede proponer y el backend no controla:
  1. Texto (la bienvenida)
  2. Reglas
  3. Botones (links)
  4. Calendario
  5. Imágenes
  6. Comunidades relacionadas

**5. El `PUT`, paso a paso**

1. Verifica la sesión, que `userId` sea el de la sesión (`403 USER_MISMATCH`) y que sea moderador del grupo (`403 NOT_MODERATOR`).
2. Valida la lista entera antes de escribir nada (límites de arriba). El primer error responde `422 INVALID_WIDGET` con `index` y `field`.
3. Cada widget con `id`:
   - si es de este grupo, se actualiza;
   - si no lo es, da `422 INVALID_WIDGET` con `field: "id"`.
   
   Un widget sin `id` es nuevo. Los que estaban y no vienen se borran.
4. Todo en **una transacción**: o se guarda la lista entera, o nada.
5. Imágenes (P-029): limpia y achica las que llegaron nuevas, igual que el avatar y el banner del grupo (sin EXIF, al ancho máximo). Borra del storage las que ya no usa ningún widget.

**6. Validaciones que hace el backend**

- Los límites de arriba, después de recortar espacios.
- El título es obligatorio salvo en Imágenes.
- `url` y `linkUrl`: `http(s)` o una ruta del sitio que empieza con `/` (nunca `//`), de hasta 2048 caracteres. Nunca `javascript:` ni `data:`.
- `communityIds`:
  - que existan;
  - sin repetidos;
  - no puede estar el propio grupo.
  
  Si no, `field: "communityIds"`.
- `images[].imageUrl`: solo una URL que salió de `POST /uploads/community-image` para **este** grupo. Así nadie mete una imagen de afuera.
- Eventos: `endsAt`, si viene, no puede ser anterior a `startsAt`.

**7. Dos moderadores a la vez (opcional, recomendado)**

- El `PUT` reemplaza todo. Si dos moderadores editan a la vez, el segundo que guarda pisa al primero sin saberlo.
- Proponemos que el `GET` sume `updatedAt` (la última vez que se guardó la lista) y que el `PUT` lo mande como `ifUpdatedAt`.
- Si no coincide, responde `409 WIDGETS_CONFLICT`. El front avisaría "Otro moderador cambió los widgets" y recargaría la lista (lo sumamos cuando lo acepten).
- Es un campo nuevo en la respuesta: el esquema del front ya lo tolera, así que no rompe nada si llega antes.

**8. Preguntas para el backend**

- **Grupos de un activo** (`type: ASSET`, como `#btc`): su página muestra la ficha de mercado, no widgets (CW-03). ¿El `PUT` los rechaza (`422 WIDGETS_NOT_SUPPORTED`) o los dejamos editar para más adelante? El front hoy no muestra "Editar widgets" en un activo.
- **¿Rate limit propio para el `PUT`?** Hoy cuenta como cualquier pedido (P-063). Con el tope de 20 widgets no debería hacer falta.
- **Seed de `dev`:** ¿pueden cargar widgets de ejemplo en `#macro`, `#crypto` y `#acciones`? Les pasamos los nuestros (`src/mocks/fixtures/widget-seeds.ts`). Así el smoke y las pruebas con login tienen datos reales.

**9. Errores**

| Status | `code` | Cuándo |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | `PUT` sin sesión |
| `403` | `USER_MISMATCH` | El `userId` no es el de la sesión |
| `403` | `NOT_MODERATOR` | No modera el grupo |
| `404` | `NOT_FOUND` | El grupo no existe |
| `409` | `WIDGETS_CONFLICT` | Otro moderador guardó antes (punto 7) |
| `422` | `TOO_MANY_WIDGETS` | Más de 20 |
| `422` | `INVALID_WIDGET` | Con `index` y `field` |
| `429` | `RATE_LIMITED` | El límite general |

### P-029: Imágenes de un grupo

**Estado:** propuesta (2026-10-19), mockeada. **Fase 3 del backend** (2026-10-21). **Backend, 2026-10-22 (`dev`, handoff del 22/10):** existe `POST /uploads/community-image`, pero para el avatar y el banner de una comunidad: `{ userId, contentType, size }`, igual que `POST /uploads/avatar`, sin `communityId` ni control de moderador; la imagen se limpia y se achica recién al guardarla con `POST /communities` o `PATCH /communities/{slug}`. Para los widgets falta que el guardado de P-028 haga lo mismo con sus imágenes: la subida es la del backend desde `specs/community-create-images` (2026-11-16, ya no se mockea); el widget sigue mandando su `communityId`, que el backend ignora, y el guardado de sus imágenes espera a P-028.

**Endpoint:** `POST /api/v1/uploads/community-image` `{ userId, communityId, contentType, size }` → `{ uploadUrl, imageUrl, path }`.

**Motivo:** el widget de Imágenes (P-028). También sirve para el banner y el avatar del grupo cuando exista "Editar comunidad".

**Cambio:** el mismo flujo de URL firmada que `POST /uploads/post-image` (P-013): JPEG, PNG, WebP o GIF (nunca SVG), hasta 5 MB. Solo moderadores de esa comunidad (`403 NOT_MODERATOR`).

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
