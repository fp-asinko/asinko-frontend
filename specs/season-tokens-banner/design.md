# Banner de Season Tokens — Design

> **Estado:** aprobado el 2026-12-23 e implementado. Cambios respecto del borrador, anotados en cada punto: el mensaje de error es propio (§ 6), el mock no ve la sesión (§ 3) y el título va balanceado (§ 5); y, por la revisión de `ui-reviewer`, el botón espera la lista en su propio `Suspense` (§ 4), mide 44 px y al anotarse el foco pasa a la confirmación (§ 6).

## 1. Dónde vive

Anotarse en la lista es negocio (una Server Action y un endpoint), así que el banner sale de
`components/organisms/right-column/` y pasa a un feature nuevo, `features/season-tokens/`:

```
features/season-tokens/
├── components/
│   ├── season-tokens-banner.tsx        # Server Component: la tarjeta (ST-03 a ST-07)
│   ├── season-tokens-banner.test.tsx
│   ├── notify-launch-button.tsx        # 'use client': el botón y "You're on the list" (ST-08 a ST-12)
│   └── notify-launch-button.test.tsx
├── actions/
│   ├── join-waitlist.action.ts         # PUT, con el userId de la sesión
│   └── join-waitlist.action.test.ts
├── lib/
│   ├── waitlist-api.ts                 # server-only: getWaitlistStatus, joinWaitlist
│   └── waitlist-api.test.ts
└── index.ts
```

- `app/[locale]/@right/page.tsx` importa `SeasonTokensBanner` **por su ruta** (no por el `index`,
  `seo.md`) en lugar de `SeasonTokensTeaser`, y le pasa el estado.
- Se borran `season-tokens-teaser.tsx`, su test y su export; los textos `rightColumn.tokens` pasan
  al namespace `seasonTokens`, que se suma a `CLIENT_NAMESPACES` (el botón es cliente).
- `specs/right-column`: RC-02 queda tachado con una nota que apunta a esta spec.

## 2. Contrato (P-070, propuesta)

```
GET /api/v1/waitlists/season-tokens?userId={uuid}
  200 { "joined": boolean }
  401 sin sesión · 403 USER_MISMATCH

PUT /api/v1/waitlists/season-tokens   { "userId": uuid }
  200 { "joined": true }               idempotente: anotarse dos veces no es un error
  401 · 403 USER_MISMATCH · 422 VALIDATION
```

- Esquema en `src/lib/api/contract/waitlists.ts`: `waitlistStatusSchema = z.object({ joined: z.boolean() })`.
- **Por qué `PUT`:** el resultado es el mismo con uno o con diez pedidos (estado "anotado"), y el
  front no necesita distinguir "ya estaba".
- **Por qué un recurso genérico (`waitlists/{name}`):** el backend puede sumar otras listas (el
  Creator Program, la app) sin otro endpoint. El front solo usa `season-tokens`.
- Se escribe en `docs/references/api/proposals.md` como P-070, con su motivo, y va en la próxima
  respuesta al backend.

## 3. Mock

`src/mocks/waitlists.ts`, dos rutas en `MOCK_ROUTES` con `kind: 'proposal'`, `implemented: false`:

- Un `Set` en memoria de los `userId` anotados; el usuario demo arranca **sin** anotar.
- **El mock no ve la sesión** (como los widgets de un grupo real): toma cualquier `userId` válido; el `403 USER_MISMATCH` lo da el backend. Sin `userId` válido →
  `422`. El `PUT` agrega al `Set` y responde `{ joined: true }`.
- `fixtures.test.ts` corre cada ruta con su `example`; tests propios para el 422, el 404 de otra lista y la
  idempotencia.

## 4. Datos en el servidor

`HomeRight` (`@right/page.tsx`) ya lee el `viewer`. Con sesión llama a `getWaitlistStatus()`:

| Resultado           | Lo que recibe el banner                                                 |
| ------------------- | ----------------------------------------------------------------------- |
| sin sesión          | `status: 'guest'`                                                       |
| `{ joined: true }`  | `status: 'joined'`                                                      |
| `{ joined: false }` | `status: 'open'`                                                        |
| fallo de la API     | `status: 'open'` (ST-12; el cliente de la API ya reporta lo inesperado) |

`SeasonTokensBanner` recibe solo `status` (Interface Segregation): ni el `userId` ni la respuesta.

## 5. La tarjeta (Server Component)

```
section[aria-labelledby] .relative .overflow-hidden .rounded-xl
  bg-primary text-primary-foreground
  dark:border dark:bg-surface dark:text-foreground
  ├── svg (hexágono, aria-hidden)  absolute, esquina superior derecha, -right-9 -top-9, size-28
  ├── div  "⬡ TOKENS" + píldora "Coming soon"
  ├── h2   "Post well. Get paid."           text-xl font-bold leading-tight text-balance (pr-14: no pisa el hexágono; entra en una línea)
  ├── p    cuerpo                           type-small, text-primary-foreground/70 · dark:text-muted-foreground
  └── NotifyLaunchButton status=…
```

- **El hexágono**: un SVG propio de pocas líneas (un hexágono relleno `fill-brand-dot` y uno de
  contorno adentro, `stroke-primary-foreground/30`), como en el diseño. No es un ícono de
  `lucide-react`: es ilustración. El ícono chico de la fila de arriba sí es `HexagonIcon`.
- **La píldora "Coming soon"** sobre el fondo oscuro: `bg-primary-foreground/15`, texto
  `primary-foreground`; en el oscuro, `bg-muted text-muted-foreground` (la de hoy).
- **Contraste**: blanco al 70 % sobre `--primary` mide más de 7:1; se agrega el par al test. Los
  pares nuevos: `brand-dot-foreground` sobre `brand-dot` (claro y oscuro) y `brand-dot` sobre
  `primary` (el botón contra la tarjeta, 3:1 para el control).

## 6. El botón (`NotifyLaunchButton`, cliente)

- `status: 'guest'` → `requireAccount('notify')` abre el modal; `GatedAction` suma `'notify'` con
  su texto en `authGate` ("Join Asinko to get notified at launch").
- `status: 'open'` → `useTransition` + `joinWaitlist()`: el botón con `aria-disabled` y "tap"
  bloqueado mientras corre (ST-09). `ok` → estado local `joined`.
- `status: 'joined'` (o después de anotarse) → `<p role="status">` con `CheckIcon` y "You're on the
  list". El `role="status"` hace que se anuncie al cambiar, y al cargar ya anotada se lee como texto.
- Error → `<p role="alert">` debajo, con un mensaje propio (`seasonTokens.error`): el namespace `api` no llega al cliente, como en `JoinButton`. `text-primary-foreground/75`. Un `api.errors.UNAUTHENTICATED` abre el modal en lugar del mensaje.
- Estilo: `h-10 rounded-full bg-brand-dot px-4 text-brand-dot-foreground type-action tap
hover:bg-brand-dot/90`, foco `focus-visible:ring-2 ring-primary-foreground ring-offset-2
ring-offset-primary` (dark: `ring-foreground ring-offset-surface`).

## 7. La action

`join-waitlist.action.ts`: sin input del cliente (nada que validar más que la sesión). Lee el
`viewer`; sin sesión → `{ ok: false, error: 'api.errors.UNAUTHENTICATED' }`. Llama a `joinWaitlist(viewer.id)`
y devuelve `ActionResult<{ joined: true }>`. Tests: sin sesión, el `userId` sale de la sesión, error
de la API.

## 8. Tokens y design system

- `globals.css`: `--brand-dot-foreground` (`#ffffff` en `:root`, `#111214` en `.dark`, el
  `--primary-foreground` de cada tema) y `--color-brand-dot-foreground` en `@theme inline`.
- `design-system.md § Tokens de Asinko`: el azul suma una cuarta excepción, "el banner de Season
  Tokens de la columna derecha (`specs/season-tokens-banner`, PO 2026-12-23): el botón y el hexágono".

## 9. Presupuesto de JS

**Medido el 2026-12-23** (macOS, build de producción, con el `Suspense`): el Home, 200,9 KB (antes 201,0: la tarjeta vieja ya no está); un grupo, 204,0; el perfil, 203,5. El botón importa la action directo: no hizo falta pasarla por prop.

El botón es la única pieza cliente nueva, en la columna del Home (otra entrada, `seo.md`): importa
`useAuthGate` (ya viaja en el layout), la action y `CheckIcon`. Se mide con `performance.spec.ts`;
el Home hoy pesa 201,0 KB de 205. Si se pasara, el botón se carga con la action como prop desde el
servidor (sin importar el módulo de la action en el cliente).

## 10. Tests

| Qué                                                                                                                        | Dónde                                                  |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| La tarjeta: título, texto, píldora, hexágono oculto, un solo h2 (ST-03 a ST-07)                                            | `season-tokens-banner.test.tsx`                        |
| Botón: invitado abre el modal; anotarse; pendiente; error; 401; ya anotada (ST-08 a ST-12)                                 | `notify-launch-button.test.tsx`                        |
| Action y `lib`                                                                                                             | `join-waitlist.action.test.ts`, `waitlist-api.test.ts` |
| Mock y contrato                                                                                                            | `fixtures.test.ts`, `waitlists.test.ts`                |
| Contraste de los pares nuevos                                                                                              | `tokens-contrast.test.ts`                              |
| Claves en los tres idiomas; namespace cliente                                                                              | tests de mensajes y `client-messages`                  |
| e2e: el banner en el Home desktop, anotarse con el usuario demo, invitado abre el modal, axe claro y oscuro, peso del Home | `e2e/season-tokens.spec.ts`, `performance.spec.ts`     |

## 11. Después de la revisión (`ui-reviewer`, 2026-12-23)

- **Foco al anotarse:** el botón desaparece bajo el foco. La confirmación es un `<p tabIndex={-1}>` que recibe el foco solo después de anotarse (no al cargar ya anotada); el lector la lee al enfocarla, sin región `status` aparte (se leería dos veces). Test: `notify-launch-button.test.tsx` y el e2e (`toBeFocused`).
- **44 px:** el botón y la confirmación miden `h-11`, la recomendación para una acción principal; el alto no cambia al anotarse.
- **La lista no frena la columna:** `SeasonTokensBanner` recibe el botón como `notify` (un `ReactNode`). La página lo dibuja con `<Suspense fallback={<NotifyLaunchSkeleton />}><WaitlistNotify /></Suspense>` (`waitlist-notify.tsx`): el texto sale enseguida y solo el botón espera, con un esqueleto del mismo alto. `HomeRight` ya no espera `getWaitlistStatus()`.
- **El título de 20 px** queda con clases sueltas, como dice § 5: no está en la escala `type-*` y no se repite.
