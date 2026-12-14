# Onboarding guiado — Estado (en pausa)

> **En pausa desde el 2026-12-14.** El desarrollo se detiene temporalmente. Lo construido queda en `develop` porque está terminado, probado y funciona con el backend real (el backend ya tiene todo lo que usa; P-065 no bloquea). Este archivo resume dónde quedó y cómo retomarlo. El detalle sigue en `requirements.md`, `design.md` y `tasks.md`.

## Qué está hecho

| Etapa                       | Qué incluye                                                                                                               | Jira                          | Commits en `develop` |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------------- |
| v1: la página `/onboarding` | Tres pasos (temas, grupos, personas), Atrás, Omitir y Saltear todo, entrada desde `/welcome` y desde "Completá tu perfil" | MVP-433 a MVP-444, Finalizado | hasta `a782d7a`      |
| Revisión 2: el modal        | Los mismos tres pasos dentro del modal de cuenta, después de elegir el username; cerrar el modal = saltear todo           | MVP-449 a MVP-455, Finalizado | `a782d7a..a81d6e5`   |

- **Dónde vive:** `src/features/auth/onboarding/` (página, pasos, actions `loadOnboardingStep`, `finishOnboarding` y `completeOnboarding`), la vista `onboarding` del organismo `auth-gate` y `OnboardingPrompt` en `features/communities` ("Completá tu perfil").
- **Entradas:**
  - Registro desde el modal → onboarding en el mismo modal → perfil nuevo.
  - Registro desde la página `/welcome` → la página `/onboarding?next=<destino>`.
  - "Completá tu perfil" en el propio perfil: "Unirte a grupos" (con menos de 3 grupos) y "Encontrar personas" abren el modal.
  - La página `/onboarding` sigue como respaldo para `/welcome` y links directos. **Por URL nunca se abre el modal.**
- **Tests:** unitarios de cada componente y action, y `e2e/onboarding.spec.ts` (mobile y desktop, tres idiomas, axe). `auth`, `signup-landing`, `profile-showcase` y `theses` pasan por el onboarding.
- **Peso (2026-12-14):** el Home 239,7 KB; un grupo 242,6; el perfil 242,9; `/onboarding` 228,0. **Margen: 0,1 KB en el perfil** sobre el tope de 243 (`docs/ai-guidelines/seo.md`).

## Pendiente

1. **Prueba manual:** al terminar el onboarding desde "Completá tu perfil", si la tarjeta desaparece con el `router.refresh()`, ver dónde queda el foco del teclado (R7).
2. **P-065** (`docs/references/api/proposals.md`): pasársela al backend (Eugenio). Mientras tanto, el front traduce los temas por `slug` en `messages/`.
3. **Cerrar la historia MVP-152** en Jira.

## Deuda conocida

- Las píldoras del feature (`pills.ts`) están fuera de `Button`/`cva`, como en "Completá tu perfil".
- La barra de avance está hecha a mano en vez del `Progress` de shadcn.
- El `text-[0.625rem]` del acierto en las filas de personas, igual que en `people-list.tsx`.
- El presupuesto de JS está al límite: cualquier byte en `auth-gate-forms.tsx` (lo importa el layout) cuenta en todas las rutas. **No importar `DialogTitle` ahí** (+22 KB: trae el diálogo entero).

## Cómo probarlo

- **Con tu cuenta (backend real):** en tu perfil, "Completá tu perfil" → "Unirte a grupos" o "Encontrar personas". Si la tarjeta está oculta, "Deshacer" o borrar la cookie `asinko-profile-checklist`.
- **El registro completo:** hace falta una cuenta nueva, o un server con `API_MOCKS=true` (usuario demo `demo@asinko.dev`).

## Cómo retomarlo

1. Leer este archivo y la sección "Revisión 2" de `tasks.md`.
2. Resolver los pendientes de arriba.
3. Un cambio nuevo de alcance va como revisión 3 del spec (requirements → design → tasks, con aprobación), en una rama `feature/onboarding-<tema>` desde `develop`.
4. Medir el peso antes de sumar código al modal (`e2e/performance.spec.ts`).
