# Integración con el backend

> `asinko-web` (este repo) es **solo el frontend**. El backend es [`asinko-app`](https://github.com/eceraolo/asinko-app): API REST en `/api/v1`, Postgres con Prisma y autenticación con Supabase. Este repo **no accede a la base de datos** ni usa Prisma.

## Arquitectura

```
Navegador ──► asinko-web (Next.js)  ──HTTP──►  asinko-app /api/v1  ──►  Supabase (Postgres + Auth)
              Server Components                 route handlers
              Server Actions
```

- **El navegador nunca llama a la API directo.** Todas las llamadas salen del servidor de `asinko-web`: Server Components para leer, Server Actions para escribir (ver `security.md`).
- El contrato vive en [`docs/references/api/`](../references/api/README.md) (snapshot del contrato del backend).

## Configuración

| Variable            | Dónde    | Para qué                                                                                                                                                                                                                                                                          |
| ------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `API_BASE_URL`      | Servidor | URL base de `asinko-app` por ambiente (sin `NEXT_PUBLIC_`). Desarrollo: `https://asinko-app-web-git-dev-asinko1.vercel.app`, la rama `dev` (o `http://localhost:3001` con el backend local). `asinko-app-web.vercel.app` es producción. La API y Supabase van juntos por ambiente |
| `SUPABASE_URL`      | Servidor | Mismo proyecto Supabase que el backend (`specs/auth`). Obligatoria en producción                                                                                                                                                                                                  |
| `SUPABASE_ANON_KEY` | Servidor | Key pública; la protección real son las políticas RLS. Solo del servidor: el navegador no habla con Supabase                                                                                                                                                                      |
| `RESEND_API_KEY`    | Servidor | Clave de Resend para mandar los reportes de bugs (`specs/beta`). Obligatoria en producción; sin ella, el envío se simula                                                                                                                                                          |
| `API_FRONT_KEY`     | Servidor | Secreto compartido con el backend para su límite de pedidos (`specs/rate-limit-ip`, P-063). Uno por ambiente, de 32 caracteres o más; lo genera el backend y lo pasa por un canal privado. Obligatoria en producción                                                              |

Todas validadas en `src/env.ts` (ver `libraries.md`).

**El único mail que sale de este repo** es el reporte de bugs (`specs/beta` revisión 2): una Server Action lo manda con Resend (`src/lib/email/send-email.ts`), en texto plano, a `dev@asinko.com`. No pasa por el backend porque no es un dato del producto. Todo otro correo (confirmar la cuenta, recuperar la contraseña) lo manda Supabase. **Nunca** usar la `service_role` key de Supabase en este repo.

## Cliente HTTP

Un único cliente en `src/lib/api/` (`import 'server-only'`) que todos los features usan desde su `lib/`. Principio: **el front no confía en el backend**. Toda respuesta se valida, todo fallo vuelve como resultado tipado y ningún secreto ni dato personal cruza al navegador o a los logs.

```ts
const result = await apiRequest({
  method: 'GET',
  path: '/api/v1/profiles/:identifier', // patrón del contrato
  params: { identifier: username }, // el cliente los codifica
  schema: rawProfileSchema, // forma cruda del backend, obligatoria
})
```

- **Rutas como patrones del contrato con parámetros con nombre.** El cliente codifica cada valor (`encodeURIComponent`): un `../`, `?` o `#` en un username o slug nunca cambia la ruta. TypeScript exige exactamente los parámetros que pide el patrón. Nunca se arma un path concatenando strings.
- **Validación de cada respuesta con zod** (obligatoria). Si no cumple el esquema es un fallo `VALIDATION` (cambió el contrato): se reportan los campos que fallaron, nunca sus valores.
- **Timeout de 10 s** en cada request (`API_TIMEOUT_MS`, de 1 a 60 s). Subirlo solo en desarrollo contra un backend lento (por ejemplo, el backend local contra una base en otro continente); nunca para esconder una API lenta en producción.
- **Quién es el visitante** (`specs/rate-limit-ip`): el backend limita los pedidos a 60 por minuto, al usuario con sesión y a la IP sin ella. Como todos los pedidos salen de nuestro servidor, cada pedido a la red lleva `X-Asinko-Front-Key` (`API_FRONT_KEY`) y `X-Asinko-Client-IP`, el primer valor de `x-forwarded-for`, que Vercel reescribe. Sin la key no se manda ninguno; una IP que no valida no se manda. Las rutas mockeadas no los llevan. La IP nunca va a logs ni a Sentry. Pasado el límite, `429 RATE_LIMITED`.
- **Nunca lanza por el resultado de un request**: siempre devuelve `ApiResult` (ver Errores). Solo lanza ante un bug propio, como un parámetro de ruta faltante.
- **El endpoint se identifica por su patrón** (`GET /api/v1/profiles/:identifier`) en errores y reportes, nunca por la URL concreta: puede llevar un username, un email o un id.

### Por feature: esquema crudo + mapper

Cada feature define en su `lib/`:

1. El **esquema crudo**: la forma real que devuelve el backend.
2. Un **mapper** a un **tipo de dominio** propio, con los nombres y la forma que necesita la UI.

La UI solo conoce tipos de dominio. Si el backend renombra un campo o cambia un formato, se ajusta el mapper y nada más. De paso, el mapper deja solo los campos que la UI usa: a los Client Components nunca les llega la respuesta completa (`security.md`).

### Validar antes de la red

Los parámetros con formato conocido (ids, slugs, cursores) se validan con zod en la función del feature **antes** de llamar a la API. Si no cumplen, se devuelve `invalidInput(endpoint)` sin gastar un request.

### Listas: degradación elegante

En listados (feed, comunidades), un ítem mal formado no tira abajo la lista: el esquema de la lista acepta ítems desconocidos y `keepValidItems(items, itemSchema, endpoint)` se queda con los válidos y **reporta a Sentry cuántos descartó y qué campos fallaron**. Descartar en silencio ocultaría que cambió el contrato.

### Formato del backend

| Caso          | Forma                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------- |
| Error         | `{ "error": { "code": string, "message": string, ...extra } }` (ej. `retryAfter` en 429) |
| Lista         | `{ "items": T[], "nextCursor": string                                                    | null }`, cursor opaco, 20 ítems por página |
| Sin contenido | `204` sin body                                                                           |

### Errores

Todo fallo vuelve como `{ ok: false, kind, code, errorKey, endpoint, status? }`. `errorKey` es la clave de traducción que muestra la UI.

| `kind`       | Status / causa                           | `code`                                                               | `errorKey`                                           | ¿Se reporta?        |
| ------------ | ---------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------- | ------------------- |
| `expected`   | `401`, `403`, `404`, `409`, `422`, `429` | El del backend (`NOT_FOUND`, `USER_MISMATCH`…) o derivado del status | `api.errors.<CODE>` (o `UNKNOWN` si no lo conocemos) | No                  |
| `unexpected` | `5xx`                                    | `HTTP`                                                               | `api.errors.UNAVAILABLE`                             | Sí, automáticamente |
| `unexpected` | Sin conexión                             | `NETWORK`                                                            | `api.errors.UNAVAILABLE`                             | Sí                  |
| `unexpected` | Más de 10 s                              | `TIMEOUT`                                                            | `api.errors.UNAVAILABLE`                             | Sí                  |
| `unexpected` | 2xx que no cumple el esquema             | `VALIDATION`                                                         | `api.errors.UNAVAILABLE`                             | Sí, con los campos  |

Qué hace cada pantalla (`engineering-principles.md § Manejo de errores`):

- **Contenido principal**: `getOrThrow(result)` → `error.tsx`. Un `NOT_FOUND` → `notFound()`.
- **Secciones secundarias**: estado de error local; el resto de la página sigue.
- **Server Actions**: devuelven `ActionResult` con el `errorKey`.
- `401`: la UI abre el modal de cuenta, que vuelve a la misma página al entrar (`?next=` relativo, `security.md`; `specs/auth`).

El `message` del backend **nunca llega a la UI** (viene en español y es para debug).

### Smoke tests contra el backend real

`pnpm api:smoke` llama al backend de desarrollo (`API_SMOKE_BASE_URL`, por defecto el deploy de la rama `dev` de `asinko-app`, `https://asinko-app-web-git-dev-asinko1.vercel.app`; nunca producción) con el `liveExample` de cada mock de tipo "contrato" y valida la respuesta con **el mismo esquema** que usa el mock. Detecta cuándo el backend y nuestro contrato se separaron. Solo en desarrollo: nunca en el CI normal ni contra producción. Además del `liveExample` de cada ruta, encadena lecturas que necesitan un id real (el de un perfil, el primer post del feed) para cubrir lo adoptado del backend. Solo hace `GET`: nunca escribe en la base. Se corre antes de pasarle `proposals.md` al backend, y el resultado se anota ahí.

## Sesión

Definida en `specs/auth` (MVP-210).

- El login se hace contra **el mismo proyecto Supabase** que usa el backend, con su **API REST desde el servidor** (`src/lib/auth/supabase-auth.ts`): sin `supabase-js` ni `@supabase/ssr`. El navegador nunca habla con Supabase ni ve un token.
- La sesión vive en la cookie `HttpOnly` `asinko-session` (`src/lib/auth/session.ts`): access token, refresh token, usuario y username (`null` mientras la cuenta no eligió uno).
- Cada llamada del servidor a la API lleva **`Authorization: Bearer <access_token>`** (P-002). Con Bearer, el backend ignora sus cookies y no rota nada: el riesgo de rotación del refresh token que tenía el reenvío de cookies ya no existe.
- `src/proxy.ts` renueva el access token en su último minuto, **antes** de que cualquier página o action llame a la API (`src/lib/auth/refresh-session.ts`). Convive con la lógica de locale de next-intl y la CSP (ver `i18n.md` y `security.md`).
- Google usa PKCE con dos Route Handlers fuera del locale: `/auth/google` y `/auth/callback`. El proxy no corre en `/auth/`. `NEXT_PUBLIC_GOOGLE_LOGIN=off` saca el botón y `/auth/google` da 404 (`specs/launch-0104`).
- **Confirmar el correo** (`specs/launch-0104`): el registro manda `redirectTo` y el idioma de la página. Si Supabase pide confirmar, el modal muestra "Check your email". El link del correo llega a `/auth/confirm`, que guarda el `token_hash` en la cookie `asinko-confirm` (1 h) y abre el paso "Confirm your email"; recién al tocar Continue se verifica y se abre la sesión. Un login sin confirmar ofrece reenviar el correo.
- **El idioma de la cuenta** vive en la metadata de Supabase (`locale`) y elige el idioma de sus correos. Se guarda al registrarse, al cambiar de idioma desde los menús con sesión y al entrar con Google si la cuenta no tenía uno. Si falla, no se ve nada: se reporta a Sentry sin datos personales.
- Con `API_MOCKS=true` responde un **Supabase simulado** (`src/mocks/auth.ts`): `demo@asinko.dev` / `demo-password` es el usuario demo.

## `userId` explícito

Toda escritura del backend exige `userId` en el body, path o query, y lo compara contra la sesión (`403 USER_MISMATCH`).

- El `userId` **siempre sale de la sesión en el servidor** (Server Action), nunca de un campo que mande el cliente.
- Nunca se expone en formularios ocultos ni se lee de `searchParams`.

## Mocks (mientras el backend no está completo)

El front no espera al backend: lo que falta se mockea **acá**, con la forma que queremos que tenga, y esa forma se le propone al backend.

### Dónde se mockea

En el **cliente HTTP**, no en los features. `API_MOCKS` tiene tres valores:

| Valor     | Qué se mockea                                                         | Para qué                                           |
| --------- | --------------------------------------------------------------------- | -------------------------------------------------- |
| `false`   | Nada: todo va al backend                                              | Producción y desarrollo contra el backend completo |
| `missing` | Solo las rutas que el backend todavía no tiene (`implemented: false`) | Desarrollo con el backend real (hoy: activos, E14) |
| `true`    | Todas las rutas registradas, con el usuario demo como sesión          | CI y desarrollo sin backend                        |

Cuando una ruta se mockea, el cliente la responde desde `src/mocks/` en vez de llamar a la red:

- Todo el resto del camino corre igual que con datos reales: validación zod, mapeo de errores, `ActionResult`. Pasar a datos reales es **apagar el mock de esa ruta**, sin tocar el feature.
- **Mock por endpoint**, no todo o nada. Lo que el backend ya tiene (hoy, E01) va siempre contra la API real.
- **Mock por parámetro** cuando una propuesta suma un parámetro a un endpoint que ya existe (por ejemplo `?q=` en los comentarios, P-014): la ruta lleva `when` y solo atiende los pedidos con ese parámetro; el resto sigue yendo al backend.
- **Propuesta encima de una respuesta real** cuando el backend ya tiene el endpoint pero no manda algo que proponemos. Por ejemplo, los anuncios y los glosarios del feed (P-031, P-032). Con `missing`, un `MockExtension` (`MOCK_EXTENSIONS`) agrega lo propuesto a la respuesta del backend antes de validarla (`specs/glossary` GL-07).
- `src/env.ts` **rechaza `API_MOCKS` distinto de `false` en producción**: el build falla.
- Cada ruta declara `implemented`: si el backend ya la tiene (rama `dev` de `asinko-app`). Al implementarse una ruta en el backend, se marca `implemented: true` y deja de mockearse con `missing`.
- El usuario demo (`getViewer`) existe solo con `true`: con el backend real, las escrituras piden login. En ese modo, la cookie `asinko-mock-guest=1` lo apaga en un navegador, para probar la experiencia sin sesión (`specs/guest-experience`).
- Sin librería de mocking: un registro de rutas (`src/mocks/handlers.ts`) que el cliente consulta antes de ir a la red (menos de ~50 líneas, ver criterio en `libraries.md`).
- **El cliente aplica a la respuesta del mock la misma validación y el mismo mapeo de errores** que a la real: un mock también prueba ese camino.

```
src/mocks/
├── handlers.ts          # MOCK_ROUTES: método, ruta con :params, kind, schema, example y handler
├── match.ts             # Compara método + ruta y extrae los params
├── demo-user.ts         # Usuario demo (sesión mientras no hay login)
├── fixtures/            # Datos de ejemplo, uno por recurso (posts.ts, communities.ts…)
└── README.md            # Qué está mockeado y por qué (contrato sin implementar o propuesta)
```

### Reglas

- **Los mocks respetan el contrato.** Cada ruta declara el `schema` de su respuesta y un `example` de request; `src/mocks/fixtures.test.ts` ejecuta cada handler con su ejemplo y valida la respuesta. Un mock que no pasa el esquema rompe los tests.
- **Los mocks simulan también los errores** (`401`, `404`, `422`…) y la paginación con `nextCursor`, no solo el camino feliz.
- Dos tipos de mock, y siempre se sabe cuál es cuál:

  | Tipo          | Qué es                                                                  | Dónde se documenta                                                                                          |
  | ------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
  | **Contrato**  | El endpoint está en `docs/references/api/` pero no está implementado    | Nada extra: el contrato ya lo describe                                                                      |
  | **Propuesta** | El front necesita algo que el contrato no tiene (un campo, un endpoint) | Un archivo en `docs/references/api/proposals/` y su fila en `proposals.md`, con la forma exacta y el motivo |

- `proposals.md` es el índice de lo que se le pasa al backend; cada propuesta abierta vive en su archivo (`proposals/P-NNN-slug.md`). Cuando el backend lo implementa, la propuesta pasa al snapshot del contrato y se apaga el mock.

## Contrato

- El snapshot en `docs/references/api/` se actualiza en el **mismo PR** que adapta el front a un cambio del backend.
- Si el front necesita algo que el contrato no tiene (un campo, un endpoint), se escribe en un archivo de `docs/references/api/proposals/`, con su fila en `proposals.md`, y se mockea (ver arriba). **No se compensa** con lógica en el front (por ejemplo, reparsear menciones que el backend ya resuelve).
- En los tests, el cliente HTTP se mockea en el borde (las funciones de `features/<feature>/lib/`), con fixtures que respetan el contrato (ver `testing.md`).
