# A dónde lleva terminar el registro — Design

## 1. La regla

El modal ya sabe qué lo abrió: `GateRequest.action` (`components/organisms/auth-gate/auth-gate.tsx`). `signup` y `login` son los que no traen una acción pendiente (los botones de la barra, la columna de invitado y el menú "⋯"); el resto (`vote-post`, `vote-poll`, `post`, `comment`, `join`) sí.

`Landing` (`lib/auth/landing.ts`) es el resultado: `'profile' | 'page'`. `parseLanding` lee uno que vino de afuera (la cookie de Google, la marca de la vuelta): solo `profile` es uno; cualquier otro valor, o ninguno, es `page`, como antes de este spec.

## 2. El modal (SL-01 a SL-03)

- `ProfileForm.onDone(username)`: el `username` que guardó `createProfile` (`{ ok: true, data: { username } }`).
- `GateDialog` expone `action`. `AuthGateForms`, en el paso `profile`: con `action` `login` o `signup`, `router.push('/user/<username>')` (localizado, el `username` codificado); si no, `router.refresh()` como antes. Después cierra el modal.
- El botón "Elegir usuario" de la barra (una cuenta sin username) abre con `signup`: nada pendiente.

## 3. Las páginas `/login` y `/welcome` (SL-01, SL-04)

- Las dos distinguen un `next` **pedido** del de por defecto: `hasNext = safeNext(query.next, '') !== ''`. `next` sigue igual (el Home por defecto).
- Sin `next` pedido, los links entre formularios y las redirecciones no inventan uno: `/welcome` sin parámetro.
- `WelcomePageForm`: sin `next` pedido, `/<locale>/user/<username>`; con él, `next`, como antes. Navegación completa (`location.assign`), como antes.

## 4. Google (SL-05)

`next` viaja así: `SocialLogins` → `/auth/google?next=` → `startGoogle` lo guarda en la cookie `HttpOnly` del flujo (`OAUTH_COOKIE`) → `/auth/callback` lo lee y arma la vuelta con `welcomePath(next)`.

- Viaja también la decisión ya tomada, no la acción: `/auth/google?next=…&landing=profile|page`, en la misma cookie y con `parseLanding` en las dos puntas.
  - El modal la toma de su acción; `/login`, de `hasNext`; la tarjeta "¿Nuevo en Asinko?", `profile`.
- `welcomePath(next, landing)` marca `?welcome=profile`, o `?welcome=1` como antes.
- `AuthGateProvider`, al ver la marca, abre el modal con `signup` (`profile`) o con `post` (una acción: de vuelta a la página).
- La marca se quita con `history.replaceState(null, …)`, como la guía de Next: con el `state` de Next, su router guardaba la dirección vieja y un `refresh` la traía de vuelta.

## 5. Archivos

| Archivo                                                                                             | Cambio                                                                              |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `lib/auth/landing.ts`                                                                               | Nuevo: `Landing` y `parseLanding`, con su test                                      |
| `components/organisms/auth-gate/auth-gate.tsx`                                                      | `action` en `GateDialog`; la marca abre con `signup` o `post`; `replaceState(null)` |
| `components/organisms/auth-gate/auth-gate-dialog.tsx`                                               | `landing` a `SocialLogins`, de la acción                                            |
| `components/organisms/auth-gate/social-logins.tsx`, `join-card.tsx`, `gate-buttons.tsx`             | `landing` explícito; "Elegir usuario" con `signup`                                  |
| `features/auth/components/profile-form.tsx`                                                         | `onDone(username)`                                                                  |
| `features/auth/components/auth-gate-forms.tsx`                                                      | Al perfil o `refresh`, por la acción                                                |
| `features/auth/components/page-forms.tsx`, `auth-pages.tsx`                                         | `hasNext`                                                                           |
| `app/[locale]/login/page.tsx`, `app/[locale]/welcome/page.tsx`                                      | `hasNext`                                                                           |
| `lib/auth/google.ts`, `app/auth/google/route.ts`, `app/auth/callback/route.ts`, `app/auth/paths.ts` | `landing` en la cookie del flujo y en la marca                                      |

## 6. Presupuesto de JS

Medido contra el build de producción, chunk por chunk (2026-11-30): un grupo pasó de 240,90 a 240,96 KB.

- La primera versión llegó a 241,07: el modal importaba `communityPath` y una función de `lib/auth/landing`, y cada módulo nuevo que importa un componente diferido suma su chunk a la lista del cargador en **todas** las páginas (`seo.md`).
- Por eso el chequeo de la acción y la ruta del perfil están escritos en el modal y en sus formularios, sin imports nuevos. El cliente de la compuerta importa `Landing` solo como tipo.

## 7. Seguridad

- El perfil es una ruta interna armada con el `username` de la respuesta del servidor (validado con zod), codificado con `encodeURIComponent`.
- `landing` es una de dos palabras: no es una URL ni se usa para armar una. Llega por query y por cookie, y `parseLanding` descarta el resto.
- `next` sigue pasando por `safeNext` (`security.md § 5`).

## 8. Fuera de este spec

Los e2e del Home y de las tesis que cuentan tarjetas del feed fallan en `develop` desde el 2026-11-25 por el reloj de los fixtures. Los arregla `specs/backend-answer-1125` (`cdc1697`); acá no se repite.
