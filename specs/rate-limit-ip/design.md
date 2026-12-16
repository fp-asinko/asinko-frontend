# IP del visitante en los pedidos a la API — Design

> **Estado:** aprobado por el PO el 2026-12-12 ("si").

## 1. Arquitectura

```
src/lib/api/index.ts  (apiRequest, server-only)
└── getHeaders()                         ← ya existe: hoy da el Bearer de la sesión
    ├── Authorization: Bearer …          (como hoy)
    └── frontHeaders(key, ip)            ← nuevo
        ├── key = env.API_FRONT_KEY
        └── ip  = await visitorIp()      ← nuevo, src/lib/api/visitor-ip.ts
```

- **Los headers van en `getHeaders`**, el gancho que el cliente ya llama en cada pedido a la red (`create-client.ts`, `callNetwork`). `createApiClient` no cambia: no sabe de IPs ni de secretos, y sus tests siguen igual.
- **Solo los pedidos a la red llevan los headers** (RL-04): `getHeaders` se llama únicamente desde `callNetwork`. Una ruta mockeada nunca llega ahí. Las lecturas al backend de un mock (`backendReads`, P-040) sí salen a la red, y llevan los headers como cualquier otro pedido.
- **Un módulo chico y puro** (`visitor-ip.ts`) lee y valida la IP. Separar la lectura de `headers()` del armado de los headers deja testear cada parte sin Next.

## 2. `visitor-ip.ts`

```ts
import 'server-only'

/** First address of x-forwarded-for, if it is an IP (Q2). Pure: tested without Next. */
export function parseForwardedFor(value: string | null): string | undefined

/** The visitor's IP in the current request, or undefined (no header, no request, not an IP). */
export async function visitorIp(): Promise<string | undefined>
```

- **`parseForwardedFor`:** toma lo que está antes de la primera coma, sin espacios, y lo valida con `z.union([z.ipv4(), z.ipv6()])` (RL-03). Vacío, `unknown`, un host o cualquier otra cosa → `undefined`. No acepta puertos (`1.2.3.4:5678`): Vercel no los pone, y si llegaran es que el header no es el que esperamos.
- **`visitorIp`:** `(await headers()).get('x-forwarded-for')` dentro de un `try`. Fuera de un request (`headers()` lanza), o ante cualquier error, devuelve `undefined` (RL-02, RL-07). Nunca lanza.
- **Por qué `x-forwarded-for` y no otro:** en Vercel lo reescribe la plataforma con la IP de quien se conectó, y es el que documenta. Uno solo, para no abrir la puerta a que alguien elija qué header leemos (Q2).
- **Rendering:** leer `headers()` ya pasa en las páginas (sesión, CSP con nonce): todas son dinámicas (`i18n.md`). No cambia nada.

## 3. `frontHeaders`

En `src/lib/api/front-headers.ts`, puro:

```ts
export const FRONT_KEY_HEADER = 'X-Asinko-Front-Key'
export const CLIENT_IP_HEADER = 'X-Asinko-Client-IP'

export function frontHeaders(
  key: string | undefined,
  ip: string | undefined,
): Record<string, string>
```

| `key` | `ip` | Resultado                       |
| ----- | ---- | ------------------------------- |
| no    | —    | `{}` (RL-02: sin secreto, nada) |
| sí    | no   | `{ 'X-Asinko-Front-Key': key }` |
| sí    | sí   | los dos                         |

Sin el secreto no se manda la IP: el backend la ignoraría (P-063), y es un dato personal que no hace falta que viaje.

## 4. Variable de entorno

En `src/lib/env-schema.ts`, junto a las de Supabase:

```ts
/**
 * Shared secret with asinko-app (P-063): proves a request comes from this front, so the backend
 * trusts X-Asinko-Client-IP. Server-only. Required in production (refineEnv, RL-05).
 */
API_FRONT_KEY: z.string().min(32).optional(),
```

- **Mínimo 32 caracteres:** un secreto corto se adivina. Se genera con `openssl rand -base64 32` (se documenta en `.env.example`).
- **`refineEnv`:** con `APP_ENV=production` y sin `API_FRONT_KEY`, el build falla con `FRONT_KEY_REQUIRED_ERROR` (RL-05), como `SUPABASE_REQUIRED_ERROR`.
- **`src/env.ts`:** la suma a `runtimeEnv`. **`.env.example`:** vacía, con el comentario de qué es, que es opcional fuera de producción y cómo generarla.
- **CI:** compila con `APP_ENV=preview` y mocks: no necesita el secreto (Q1).

## 5. Privacidad y Sentry (RL-06)

- `onUnexpected` reporta el patrón del endpoint, el código, el status y los campos que fallaron: nunca los headers del pedido. No cambia.
- Sentry corre con `sendDefaultPii: false` y `scrubEvent` (`sentry-options.ts`): no adjunta headers ni IPs de los pedidos salientes.
- Un test de `index.ts` dispara un fallo inesperado con secreto e IP y verifica que ninguno de los dos aparece en lo que recibe `Sentry.captureException`.
- La IP no se escribe en ningún log del front.

## 6. Errores

Ninguno nuevo. Si leer la IP falla, el pedido sale sin `X-Asinko-Client-IP` (RL-07). El `429 RATE_LIMITED` que devuelva el backend ya es un error esperado con su `errorKey` (Q4).

## 7. Tests

| Archivo                   | Qué verifica                                                                                                                                                 | Criterios           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| `visitor-ip.test.ts`      | IPv4, IPv6, varias direcciones (toma la primera), espacios, vacío, `null`, basura, con puerto; `headers()` que lanza → `undefined`                           | RL-02, RL-03, RL-07 |
| `front-headers.test.ts`   | La tabla de § 3                                                                                                                                              | RL-01, RL-02        |
| `env-schema.test.ts`      | Producción sin `API_FRONT_KEY` falla; preview sin ella pasa; menos de 32 caracteres falla                                                                    | RL-05               |
| `index.test.ts` (nuevo)   | Con `@/env` y `next/headers` mockeados: un pedido a la red lleva los dos headers; una ruta mockeada no llega a `fetch`; Sentry no recibe el secreto ni la IP | RL-01, RL-04, RL-06 |
| `e2e/performance.spec.ts` | Sin cambios: todo es de servidor                                                                                                                             | RL-08               |

`index.ts` hoy no tiene test porque arma la instancia con el `env` real (`testing.md`). Para este, `vi.mock('@/env')` con `vi.hoisted` y un `fetch` global falso, como piden las guías.

## 8. Documentación

- `api-integration.md § Configuración`: la fila de `API_FRONT_KEY`, y en § Cliente HTTP una línea sobre los dos headers (RL-09).
- P-063: el backend la implementó el 2026-12-15 y pasó al snapshot del contrato (`docs/references/api/README.md § Convenciones`). Su respuesta suma lo que no decía la propuesta: 60 pedidos por minuto para `GET /search` y para toda escritura con sesión, y la IPv6 contada por su `/64`.

## 9. Performance y accesibilidad

Sin UI y sin código de cliente: no cambia el peso de ninguna página (RL-08) ni la accesibilidad.
