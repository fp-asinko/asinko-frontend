# El cuestionario del gran inversor — Tasks

> **Estado:** borrador (2026-12-26), sobre `design.md` (aprobado por Juan el 2026-12-26: "dale"). Jira: MVP-631.

## Las preguntas vienen del backend

El front **no tiene preguntas, opciones ni inversores propios**. Todo el contenido llega de `GET /api/v1/quiz?locale=` en el idioma de la página, y el resultado lo calcula el backend:

- Ninguna tarea escribe una pregunta ni un inversor en `messages/` ni en un componente. En `messages/` van solo los textos de la interfaz ("Pregunta N de M", "Seguir después", el aviso de juego…).
- **Nada cuenta con 50:** el total, el número de cada pregunta y "unos N minutos" salen de lo que manda el backend (12 en `dev` hoy, 50 con el contenido final). Los minutos se calculan con el total (12 segundos por pregunta, redondeado hacia arriba).
- Los tipos de pregunta (`kind`) no cambian la pantalla: una pregunta nueva del contenido final, con otras opciones, se ve igual.
- Los mocks (`src/mocks/quiz.ts`) copian el contenido de ejemplo de `dev` solo para el CI y el desarrollo sin backend. Con `API_MOCKS=missing` o `false`, el cuestionario usa el contenido real del backend.
- Cuando el PO y legal aprueben el contenido, el backend lo carga y se prende el flag: **el front no cambia**.

## Tareas

Cada tarea trae sus tests y sus textos en en, es y pt (`i18n.md`). Un commit por tarea en `feature/investor-quiz-structure` (T-06 a T-09 van en uno: el runner usa las cuatro piezas).

- [x] **T-01 (S)** Contrato y mocks: el § El cuestionario en el snapshot `E01-identidad-y-cuenta.md` (las tres rutas, con la forma leída de `dev` el 2026-12-26); los esquemas crudos en `@/lib/api/contract` (`kind` como texto, `preview` y `result` opcionales); `src/mocks/quiz.ts` con el contenido de ejemplo de `dev` en tres idiomas y el estado en memoria por usuario, con la fórmula del backend; las rutas en `handlers.ts` con `implemented: true`; `fixtures.test.ts`, `401`, `422 INVALID_ANSWER` y el `DELETE`; `GET /quiz` en `pnpm api:smoke`. Hecho: los perfiles de los inversores del mock son inventados (el backend no los manda), y el smoke valida cada ítem en los tres idiomas y que los ids coincidan. → QZ-19, QZ-21
- [x] **T-02 (S)** El flag: `QUIZ_ENABLED` en `env-schema.ts`, `env.ts` y `.env.example`; `src/lib/quiz-flag.ts` (`isQuizEnabled()`, `server-only`): sin valor, prendido en `development` y `preview`, apagado en `production`. Tests de los tres entornos y de la variable. → QZ-01, QZ-16
- [x] **T-03 (M)** `features/quiz`, datos: `quiz.types.ts`, `lib/quiz-api.ts` (el contenido ordenado por `position` con `keepValidItems`; el avance con `GET`, `PUT` y `DELETE` y el `userId` de la sesión; los mappers a dominio; la foto solo del dominio de imágenes del backend) y `lib/quiz-progress.ts` (dónde retomar, la anterior, el número, los minutos con el total). Tests. → QZ-04, QZ-05, QZ-07, QZ-09, QZ-11
- [x] **T-04 (S)** Las actions: `saveQuizAnswer` (un `{ questionId, optionId }` validado con zod antes de la red, la sesión adentro, devuelve el avance nuevo en dominio) y `restartQuiz`. Tests: input inválido, sin sesión, `userId` de la sesión, `422` y error de red. → QZ-06, QZ-12
- [x] **T-05 (S)** Lo compartido a `components/` (D-02): `StepProgress` a `molecules/step-progress.tsx` y el "?" sepia a `ui/mystery-mark.tsx`; el onboarding los importa de ahí sin cambiar lo que se ve. Tests movidos; los del onboarding siguen pasando. → D-02
- [x] **T-06 (M)** La página: `src/i18n/quiz-path.ts`; las carpetas `quiz`, `cuestionario` y `questionario` con `checkQuizSegment` (308 al segmento del idioma); 404 con el flag apagado; sin sesión, a entrar con `?next=`; `noindex`; `LeftColumnScope`; `QuizView` (servidor) con el contenido y el avance en paralelo y la pantalla inicial (portada, pregunta donde retomar o resultado); el estado de contenido vacío y `error.tsx`. → QZ-01, QZ-02, QZ-04
- [x] **T-07 (M)** `QuizRunner`, `QuizCover` y `QuizQuestion`: la portada con el total y los minutos; una pregunta por pantalla con "Pregunta N de M" y la barra; elegir guarda y avanza (350 ms desde el toque); "Atrás" con lo marcado; "Seguir después" al perfil; el error con lo elegido; el foco en la pregunta nueva; el aviso de juego; el movimiento (`animate-fade-up`, `stagger`, `animate-progress-grow`). → QZ-03, QZ-05 a QZ-08, QZ-10, QZ-17, QZ-18
- [x] **T-08 (S)** `QuizPreviewCard` e `InvestorPortrait`: desde la 5.ª respuesta, el porcentaje (`animate-count-up`) y la foto borrosa del backend, o el "?"; nunca el nombre; `animate-pop-in` al aparecer. → QZ-09, QZ-18
- [x] **T-09 (M)** `QuizResult`, `DimensionCompare` y `SimilarityRanking`: el inversor con su foto nítida y su licencia (o el "?"), el porcentaje, tus dimensiones contra las suyas con los valores para el lector de pantalla, los 5 más parecidos, "Rehacer el cuestionario" con `AlertDialog` y "Ver mi perfil"; `animate-emblem-in` y `stagger`. → QZ-11 a QZ-13, QZ-18
- [x] **T-10 (S)** Las entradas: `loadOnboardingStep` suma `quiz: { total } | null` con el flag; `HintCard` con la frase y la caja "Cuestionario completo" que lleva a la página, también en `/onboarding`; `getQuizStatus` en `communities/lib` y el paso `quiz` en `profileSteps` mientras no esté terminado. Con el flag apagado, todo como hoy. Se anota en `specs/onboarding` y `specs/profile-showcase`. → QZ-14 a QZ-16
- [x] **T-11 (M)** e2e (`e2e/investor-quiz.spec.ts`) contra los mocks, mobile y desktop: empezar, el adelanto, "Seguir después" y retomar, terminar, rehacer; las entradas desde la pista y el perfil; es y pt; axe. El 404 con el flag apagado, en un test unitario de la página (el build del e2e corre con el flag prendido). La página en `performance.spec.ts`, y el peso de las demás rutas antes y después. → QZ-17, QZ-20, QZ-21
- [x] **T-12 (S)** Cierre: `ui-reviewer` y sus arreglos, `seo.md` con el peso medido, `status.md` con dónde quedó y qué falta para salir al público (el contenido y prender el flag). → QZ-20

## Orden

T-01 → T-02 → T-03 → T-04 → T-05 → T-06 → T-07 → T-08 → T-09 → T-10 → T-11 → T-12, de a una. T-05 puede ir antes si hace falta. Se integra a `develop` al cerrar la T-12, con el flag apagado en producción: llega a `develop` sin salir al público.

## Criterios y sus tests

| Criterio      | Test                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| QZ-01, QZ-16  | `quiz-flag.test.ts`; la página con el flag apagado (unitario); `profile-steps.test.ts`; `hint-card.test.tsx` |
| QZ-02         | e2e: sin sesión, a entrar y vuelve                                                                           |
| QZ-03, QZ-10  | `quiz-cover.test.tsx`; e2e                                                                                   |
| QZ-04         | `quiz-progress.test.ts`; e2e: retomar                                                                        |
| QZ-05 a QZ-08 | `quiz-question.test.tsx`, `quiz-runner.test.tsx`; e2e                                                        |
| QZ-09         | `quiz-preview-card.test.tsx`, `investor-portrait.test.tsx`; e2e                                              |
| QZ-11 a QZ-13 | `quiz-result.test.tsx`, `dimension-compare.test.tsx`, `similarity-ranking.test.tsx`; e2e: rehacer            |
| QZ-14, QZ-15  | `hint-card.test.tsx`, `load-onboarding-step.action.test.ts`, `profile-steps.test.ts`; e2e                    |
| QZ-17         | Tests de componentes por rol y foco; e2e con axe, 360 px                                                     |
| QZ-18         | Revisión a mano y regla global de movimiento reducido                                                        |
| QZ-19         | Test de claves de `messages/`; `quiz-api.test.ts` (`?locale=`)                                               |
| QZ-20         | `performance.spec.ts`                                                                                        |
| QZ-21         | Todos los de arriba; `fixtures.test.ts`                                                                      |
