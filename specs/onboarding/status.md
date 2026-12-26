# Onboarding guiado — Estado

> **Revisión 3 implementada el 2026-12-25 y ajustada el 2026-12-26** (el "?" sepia como marca, "Rehacer", la pista a lo alto, el scroll de las listas largas y el movimiento de la simulación) en `feature/onboarding-new-flow` (la simulación aprobada: "Completa tu perfil", tres preguntas con su pista, grupos y personas en el orden de tu identidad, y el panel oscuro). Falta la prueba a mano contra `dev` (Juan, con una cuenta nueva) antes de mergear. El detalle sigue en `requirements.md`, `design.md` y `tasks.md`.

## Qué está hecho

| Etapa                       | Qué incluye                                                                                                                                                            | Jira                          | Commits                       |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ----------------------------- |
| v1: la página `/onboarding` | Tres pasos (temas, grupos, personas), Atrás, Omitir y Saltear todo, entrada desde `/welcome` y desde "Completá tu perfil"                                              | MVP-433 a MVP-444, Finalizado | hasta `a782d7a`               |
| Revisión 2: el modal        | Los mismos tres pasos dentro del modal de cuenta, después de elegir el username; cerrar el modal = saltear todo                                                        | MVP-449 a MVP-455, Finalizado | `a782d7a..a81d6e5`            |
| Revisión 3: la simulación   | "Completa tu perfil" (identidad, nombre, vista previa, foto, banner, privado), preguntas con pista, grupos y personas como filas-botón, panel oscuro, barra de 4 pasos | MVP-152                       | `feature/onboarding-new-flow` |

- **Dónde vive:** `src/features/auth/onboarding/` (página, pasos, actions `loadOnboardingStep`, `saveOnboardingAnswers`, `finishOnboarding` y `completeOnboarding`), `ProfileForm` en `features/auth`, la vista `onboarding` del organismo `auth-gate` y el paso "Responde 3 preguntas" de "Completa tu perfil" en `features/communities`.
- **Orden de los pasos (R3-1):** "Completa tu perfil" es el 1 de 4; después las preguntas; con tu nombre, personas y grupos; con seudónimo, grupos y personas.
- **Entradas:**
  - Registro desde el modal → "Completa tu perfil" → onboarding en el mismo modal → perfil nuevo.
  - Registro desde la página `/welcome` → la página `/onboarding?next=<destino>` (las preguntas necesitan JavaScript; grupos y personas no).
  - "Completa tu perfil" en el propio perfil: "Responde 3 preguntas" (sin respuestas guardadas, P-074), "Unirte a grupos" (menos de 3) y "Encontrar personas" abren el modal en su paso.
  - **Por URL nunca se abre el modal.**
- **Tests:** unitarios de cada componente, hook y action; `e2e/onboarding.spec.ts` con seudónimo (página), con tu nombre (modal), salteado, desde el perfil (unirse y seguir, con el demo), tres idiomas, 360 px y axe en claro y oscuro. `auth`, `signup-landing`, `profile-showcase`, `password-recovery` y `theses` pasan por "Completa tu perfil" o el onboarding.
- **Peso (2026-12-26, macOS):** el Home 201,2 KB; un grupo 204,4; el perfil 204,2; `/onboarding` 202,6. **Margen: 0,6 KB en un grupo** sobre el tope de 205 (`docs/ai-guidelines/seo.md`).

## Arreglos que salieron de la revisión 3

- **El modal de cuenta estaba fuera de `JoinedProvider`:** unirse o seguir dentro del modal nunca marcaba la fila (el estado era el vacío por defecto). Venía de la revisión 2; no se veía porque su e2e se unía en la página. Ahora `JoinedProvider` envuelve a `AuthGateProvider` en el layout.
- **El foco al cambiar de vista en el modal:** cuando el botón tocado sale del DOM ("Continuar" del perfil, "Ver mi pista"), Base UI le da el foco al diálogo después del efecto del paso. El título del paso y el de la pista lo vuelven a tomar en el cuadro siguiente.
- Se borró lo que quedaba de la foto de Google (`photoSuggestion`, `google-photo.ts`, `suggested-photo.ts`): el precargado (`signup-prefill`) la reemplaza.

## Pendiente

1. **Prueba manual contra `dev`** (Juan, con una cuenta nueva): el registro completo con tu nombre y con seudónimo, y "Responde 3 preguntas" desde el perfil (solo aparece cuando el backend tenga P-074).
2. **P-074** (`docs/references/api/proposals.md`): pasársela al backend.
3. Revisión de producto de las traducciones a pt (TODO(i18n) en el PR).
4. Cerrar la historia MVP-152 en Jira al mergear.

## Deuda conocida

- Las píldoras del feature (`pills.ts`) están fuera de `Button`/`cva`, como en "Completá tu perfil".
- La barra de avance está hecha a mano en vez del `Progress` de shadcn.
- Los mocks de unirse y seguir solo aceptan al usuario demo: los e2e con cuentas nuevas no se unen a nada.
- El presupuesto de JS está ajustado: cualquier byte en `auth-gate-forms.tsx` (lo importa el layout) cuenta en todas las rutas. **No importar `DialogTitle` ahí** (+22 KB: trae el diálogo entero).

## Cómo probarlo

- **Con tu cuenta (backend real):** en tu perfil, "Completa tu perfil" → "Unirte a grupos" o "Encontrar personas". Si la tarjeta está oculta, "Deshacer" o borrar la cookie `asinko-profile-checklist`.
- **El registro completo:** hace falta una cuenta nueva, o un server con `API_MOCKS=true` (usuario demo `demo@asinko.dev`, que sale con seudónimo porque no tiene nombre visible).
