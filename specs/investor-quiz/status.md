# El cuestionario del gran inversor — Estado

> **Estructura implementada el 2026-12-26** en `feature/investor-quiz-structure` (MVP-631), **con el flag `QUIZ_ENABLED` apagado en producción**: llega a `develop` sin salir al público. Las preguntas, las dimensiones y los inversores los trae el backend (`GET /api/v1/quiz?locale=`); hoy `dev` tiene un contenido de ejemplo de 12 preguntas con "[ejemplo]". El detalle sigue en `requirements.md`, `design.md` y `tasks.md`.

## Qué está hecho

| Parte      | Qué incluye                                                                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrato   | Esquemas de las cuatro rutas (`lib/api/contract/quiz.ts`), mocks con sus errores y el smoke contra `dev` (pasa, en es, en y pt)                                                               |
| Flag       | `QUIZ_ENABLED` (`src/lib/quiz-flag.ts`): sin valor, apagado solo en producción                                                                                                                |
| Página     | `/quiz`, `/cuestionario`, `/questionario` (308 desde la palabra de otro idioma, `noindex`, pide entrar): portada, una pregunta por pantalla, el adelanto desde la 5.ª, el resultado y Rehacer |
| Entradas   | La caja "Cuestionario completo" en la pista del onboarding y el paso en "Completa tu perfil" (primero cuando ya empezó)                                                                       |
| Compartido | La barra de pasos (`molecules/step-progress`) y el "?" sepia (`ui/mystery-mark`), que el onboarding usa desde ahí                                                                             |

- **Dónde vive:** `src/features/quiz/` (página, componentes, actions `saveQuizAnswer` y `restartQuiz`, `lib/quiz-api.ts`), `getQuizEntryOf` en el onboarding y `getQuizStatus` en `features/communities`.
- **Tests:** unitarios de cada componente, action y función de `lib/`; `e2e/investor-quiz.spec.ts` (sin sesión, el recorrido entero con el adelanto, "Seguir después" y volver desde el perfil, el resultado y Rehacer, la pista, es y pt con el 308, axe), mobile y desktop. El 404 con el flag apagado, en `quiz-page.test.tsx`.
- **Peso (2026-12-26, macOS):** `/quiz` 202,3 KB; `/onboarding` 203,8; el Home 201,4; un grupo 204,5; el perfil 204,4. **Margen: 0,5 KB en un grupo** sobre el tope de 205 (`docs/ai-guidelines/seo.md`).

## Arreglos que salieron del e2e

- **La confirmación de Rehacer** (`AlertDialog`) llevaba `/quiz` a 221,9 KB: se carga al primer toque (`redo-dialog.tsx`).
- **El caché del router** (30 s, `specs/feed-navigation` FN-04) mostraba el cuestionario sin las respuestas de después al volver: `QuizRunner` lo vacía al salir si guardó algo (design D-05).
- **El paso del perfil** quedaba fuera de la vista con el cuestionario a medias (la tarjeta muestra los primeros pendientes): ya empezado, va primero.

## Arreglos que salieron del `ui-reviewer`

- **Tocar la respuesta ya marcada no hacía nada** (un grupo de radios no avisa): "Reintentar" junto al error y "Siguiente" en una pregunta ya respondida.
- Los porcentajes con `useFormatter` ("64 %" en es); el adelanto se anuncia al cambiar (`aria-live`) y dejó de ser un `<aside>` sin nombre.
- La confirmación de Rehacer con `AlertDialogAction` y un estado que dice "Empezando de nuevo…"; el estado vacío con su h1; la licencia de la foto corta las URL largas; el anillo del inversor más grande que tu punto cuando coinciden; `text-7xl` en lugar de `text-[4.5rem]`; la barra de pasos con `aria-valuemin={0}`.

## Qué falta para salir al público

1. **El contenido** (backend): las 50 preguntas, las dimensiones y los inversores reales, con sus textos en es, en y pt, sus fotos (dominio de imágenes del backend) y la licencia de cada una. El front no cambia: toma lo que mande.
2. **Prender el flag** en producción (`QUIZ_ENABLED=true` en Vercel), cuando el contenido esté.
3. **Prueba manual contra `dev`** (Juan, con una cuenta de prueba): el recorrido entero, la pista y el paso del perfil.
4. Revisión de producto de las traducciones a pt (TODO(i18n) en el PR).
5. Cerrar MVP-631 en Jira al mergear.

## Deuda conocida

- Del `ui-reviewer`, sin aplicar: las opciones miden 40 px de alto (el mínimo es 24; lo recomendado para la acción principal, 44): cambiarlo toca también las preguntas del onboarding, ajustadas con la simulación. El rótulo en mayúsculas (`type-meta font-semibold tracking-[0.06em] uppercase`) y el "?" de 26 px se repiten en el cuestionario y el onboarding: sería un token tipográfico nuevo (`type-`), a decidir con diseño. `columns` de `ChoiceGroup` con un ternario en vez de `cva`, y algunos tests que miran clases (`mystery-mark`, `dimension-compare`, `choice-group`).

- Las píldoras del feature (`pills.ts`) están copiadas del onboarding, fuera de `Button`/`cva`, como allá.
- Los perfiles de los inversores del mock son inventados (para que el resultado varíe); los reales los calcula el backend.
