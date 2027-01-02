# Nuevo mensaje desde la bandeja — Tasks

> **Spec:** `message-compose` · **Estado:** ✅ aprobado (Juan, 2026-12-31), con Q3 en el panel derecho
> Cada tarea lleva sus tests (`testing.md`) y deja el gate verde (`format:check`, `lint`, `typecheck`, `test:coverage`).

## Orden

```
T-01 ── T-02 ── T-03 ── T-04 ── T-05
```

## Tareas

- [x] **T-01 (S)** `fold` compartido y el filtro (DNM-3):
  - `src/lib/text/fold.ts`; `highlight.ts`, `emoji-search.ts`, `lib/posts/paths.ts` y `mocks/search.ts` pasan a usarlo;
  - `lib/match-person.ts` (`cleanQuery`, `matchesPerson`);
  - Tests: `fold.test.ts`, `match-person.test.ts` (acentos, mayúsculas, `@`, espacios, nombre nulo, 100 caracteres). Los tests de los cuatro que cambian siguen verdes.
  - → NM-07
- [x] **T-02 (M)** La fuente, el mock y la action (DNM-2, DNM-3, DNM-5):
  - `getFollowing(me, { q, cursor })` en `messages-api.ts`, con `q`, el cursor validado, `keepValidItems` y el filtro;
  - `q` en el mock de `following`, antes de paginar;
  - `loadFollowing` (`actions/following.action.ts`): una página sin texto; hasta 10 con texto, con `more`;
  - ~~`rememberBlocked` en `messages-store`~~: descartado en T-05, lo resuelve el backend (DNM-9);
  - Tests: `messages-api.test.ts` (con y sin P-081, ítem roto, cursor inválido), `following.action.test.ts` (input inválido, sin sesión, el id de la sesión, el tope de 10 y `more`), el del mock.
  - → NM-05, NM-07, NM-08, NM-09, NM-16
- [x] **T-03 (M)** La vista (DNM-4, DNM-6):
  - `PersonRow` y `ComposeView`, con los textos en en, es y pt;
  - Tests: `person-row.test.tsx` (nombre y sin nombre), `compose-view.test.tsx` (cada estado, filtrar con espera, la respuesta vieja descartada, "Cargar más" y el foco, `more`, sin buscador sin seguir a nadie, el anuncio de "nadie coincide", elegir llama a `onPick`).
  - → NM-04, NM-06, NM-11 a NM-15, NM-17
- [x] **T-04 (M)** La ventana (DNM-1):
  - el lápiz en la cabecera de la bandeja, `composing`, `conversationWith(person)` compartido con Mensaje del perfil;
  - "Nuevo mensaje" en la bandeja vacía y su texto nuevo;
  - `specs/direct-messages`: "Fuera de alcance" y DM-11 (DNM-8);
  - Tests: `messages-window.test.tsx` (el lápiz solo en la bandeja, la vista en el panel derecho con dos paneles y en lugar de la lista con uno, Atrás, elegir abre la existente o la nueva y Atrás vuelve a la bandeja), `inbox-view.test.tsx` (el botón en la bandeja vacía).
  - → NM-01 a NM-03, NM-10
- [x] **T-05 (M)** Cierre (2026-12-31). Falta solo la prueba a mano con una sesión real contra `dev`:
  - `e2e/direct-messages.spec.ts`, en mobile y desktop: el lápiz, buscar "@FEDÉ", elegir a Federico, su conversación, Atrás a la bandeja; nadie coincide; axe con la vista abierta. Y `performance.spec.ts` (DNM-7);
  - contra `dev`: si `following` trae a alguien bloqueado. **Resuelto en el código del backend** (DNM-9): no los trae. Probar la lista con una sesión real queda para la prueba a mano;
  - `ui-reviewer`: sin bloqueantes; lo aplicado, en DNM-9;
  - `design-system.md` y `api-integration.md` no describen la ventana en detalle: sin cambios.
  - → NM-09, NM-15, NM-16

## Cada criterio y su test

| Criterio      | Test                                                           |
| ------------- | -------------------------------------------------------------- |
| NM-01 a NM-03 | `messages-window.test.tsx`, `inbox-view.test.tsx`, e2e         |
| NM-04, NM-06  | `compose-view.test.tsx`, `person-row.test.tsx`                 |
| NM-05         | `following.action.test.ts`, `compose-view.test.tsx`            |
| NM-07         | `match-person.test.ts`, `messages-api.test.ts`, `compose-view` |
| NM-08         | `following.action.test.ts`, `compose-view.test.tsx`            |
| NM-09         | `handlers.test.ts` (el mock), el backend (DNM-9)               |
| NM-10         | `messages-window.test.tsx`, e2e                                |
| NM-11 a NM-14 | `compose-view.test.tsx`                                        |
| NM-15         | `compose-view.test.tsx`, e2e con axe                           |
| NM-16         | `following.action.test.ts`, `performance.spec.ts`              |
| NM-17         | El test de las claves de `messages/`                           |
