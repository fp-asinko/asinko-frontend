# A dónde lleva terminar el registro — Design

## 1. La regla, en un solo lugar

El modal ya sabe qué lo abrió: `GateRequest.action` (`components/organisms/auth-gate/auth-gate.tsx`). `signup` y `login` son los que no traen una acción pendiente (los botones de la barra, la columna de invitado y el menú "⋯"); el resto (`vote-post`, `vote-poll`, `post`, `comment`, `join`) sí.

```ts
// components/organisms/auth-gate/after-welcome.ts
/** Where the welcome step ends (specs/signup-landing): the profile, unless an action is pending. */
export function afterWelcome(action: GatedAction | null, username: string): 'profile' | 'page'
```

Una función pura, sin navegación: los dos lugares que terminan la bienvenida (el modal y la página `/welcome`) la usan y deciden cómo navegar.

## 2. El modal (SL-01 a SL-03)

- `ProfileForm.onDone` pasa a recibir el `username` que devuelve `createProfile` (`{ ok: true, data: { username } }`, ya existe).
- `AuthGateForms`, en el paso `profile`: con `afterWelcome(...) === 'profile'`, `router.push({ pathname: '/user/[username]', params })` de `@/i18n/navigation` y cierra el modal; si no, `router.refresh()` y cerrar, como hoy.
- `GateDialog` expone `action` (hoy solo `next`).

## 3. La página `/welcome` y `/login` (SL-01, SL-04)

- `app/[locale]/welcome/page.tsx` distingue un `next` **pedido** de uno por defecto: `safeNext` sigue igual, y la página pasa además `hasNext: boolean` (`searchParams.next` presente y válido).
- `WelcomePageForm`: sin `next` pedido, al perfil; con él, `goTo(next)` como hoy.
- `LoginPageForm` ya manda a `/welcome?next=` solo si lo tenía: sin `next`, `/welcome` sin parámetro.

## 4. Google (SL-05)

Hoy `next` viaja así: `SocialLogins` → `/auth/google?next=` → `startGoogle` lo guarda en la cookie `HttpOnly` del flujo (`OAUTH_COOKIE`) → `/auth/callback` lo lee y arma la vuelta con `welcomePath(next)` (`?welcome=1`). El modal se abre con `openGate('signup')`: la acción se pierde.

- La acción hace el mismo viaje que `next`: `/auth/google?next=…&action=…`, guardada en la misma cookie, validada contra `GatedAction` en las dos puntas (cualquier otro valor, o ninguno, es `signup`).
- `welcomePath(next, action)` marca `?welcome=<action>`.
- El efecto de `AuthGateProvider` abre `openGate(action)` con la acción validada.
- `next` no cambia: la página de donde salió.

## 5. Archivos

| Archivo                                                                       | Cambio                                              |
| ----------------------------------------------------------------------------- | --------------------------------------------------- |
| `components/organisms/auth-gate/after-welcome.ts`                             | Nuevo, con su test                                  |
| `components/organisms/auth-gate/auth-gate.tsx`                                | `action` en `GateDialog`; `?welcome=<action>`       |
| `features/auth/components/profile-form.tsx`                                   | `onDone(username)`                                  |
| `features/auth/components/auth-gate-forms.tsx`                                | Al perfil o refresh, por `afterWelcome`             |
| `features/auth/components/page-forms.tsx`                                     | `WelcomePageForm` con `hasNext`                     |
| `app/[locale]/welcome/page.tsx`                                               | `hasNext`                                           |
| `components/organisms/auth-gate/social-logins.tsx`                            | Manda la acción a `/auth/google`                    |
| `app/auth/google/route.ts`, `app/auth/callback/route.ts`, `app/auth/paths.ts` | La acción en la cookie del flujo y en `welcomePath` |
| `specs/auth/requirements.md`                                                  | AU-03, AU-07, AU-10 remiten acá                     |

## 6. Presupuesto de JS

`afterWelcome` es una comparación; el `router.push` ya está en el modal. Sin dependencias nuevas. Se mide con `e2e/performance.spec.ts`.

## 7. Seguridad

- El perfil es una ruta interna armada con `username` de la respuesta del servidor (zod en `profileSchema`), con `params`: nunca se concatena.
- El valor de `?welcome=` se valida contra la lista de `GatedAction`; no es una URL ni llega a ningún lado.
