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
- **Peso (2026-12-26, macOS):** `/quiz` 202,7 KB; `/onboarding` 203,8; el Home 201,4; un grupo 204,5; el perfil 204,4. **Margen: 0,5 KB en un grupo** sobre el tope de 205 (`docs/ai-guidelines/seo.md`).

## Arreglos que salieron del e2e

- **La confirmación de Rehacer** (`AlertDialog`) llevaba `/quiz` a 221,9 KB: se carga al primer toque (`redo-dialog.tsx`).
- **El caché del router** (30 s, `specs/feed-navigation` FN-04) mostraba el cuestionario sin las respuestas de después al volver: `QuizRunner` lo vacía al salir si guardó algo (design D-05).
- **El paso del perfil** quedaba fuera de la vista con el cuestionario a medias (la tarjeta muestra los primeros pendientes): ya empezado, va primero.

## Arreglos que salieron del `ui-reviewer`

- **Tocar la respuesta ya marcada no hacía nada** (un grupo de radios no avisa): "Reintentar" junto al error y "Siguiente" en una pregunta ya respondida.
- Los porcentajes con `useFormatter` ("64 %" en es); el adelanto se anuncia al cambiar (`aria-live`) y dejó de ser un `<aside>` sin nombre.
- La confirmación de Rehacer con `AlertDialogAction` y un estado que dice "Empezando de nuevo…"; el estado vacío con su h1; la licencia de la foto corta las URL largas; el anillo del inversor más grande que tu punto cuando coinciden; `text-7xl` en lugar de `text-[4.5rem]`; la barra de pasos con `aria-valuemin={0}`.

## La pantalla de las preguntas, como la simulación (2026-12-26)

Juan, al probarlo en la demo: faltaba la barra por secciones. La pantalla quedó como la de 50 preguntas de la simulación: "← Tu perfil" y lo guardado arriba, la barra con un segmento por dimensión (en mobile, solo el nombre de la actual), el adelanto, "PREGUNTA N DE M" sobre la pregunta, las opciones como cajas de 48 px (`ChoiceGroup` `size="list"`, que reemplaza a `columns` y deja las opciones en 44 px o más, lo que pedía el reviewer) y "Anterior" y "Siguiente" abajo. La pausa de la simulación cada 10 preguntas ("Bloque N de 5 listo") no está: no estaba en la spec.

## El adelanto en la columna derecha (2026-12-27)

Juan, en la demo: la columna derecha aparecía vacía. Ahora muestra el panel del adelanto, oscuro como el del onboarding: la foto en misterio, el "?" hasta la 5.ª respuesta y después cuánto te pareces, y cuántas van. Sigue a cada respuesta sin pedir nada (`quiz-live.ts`). En mobile y tablet, sin columna derecha, la tarjeta sigue arriba de la pregunta. Después, la portada: empieza arriba y debajo de "Empezar" lista lo que vas a descubrir, cada dimensión con sus dos extremos; el panel no aparece en la portada (repetía su "?") y llega al empezar. `/quiz` pesa 204,2 KB (+1,5); el grupo sigue siendo la ruta más pesada, 204,5.

## El contenido de la simulación en los mocks (2026-12-27)

Juan: sacar los `[ejemplo]`. El mock pasó del contenido de ejemplo de `dev` (12 preguntas, 4 dimensiones, 4 inversores inventados) al de la simulación: 50 preguntas, 5 dimensiones (horizonte, riesgo, la corriente, la mirada y lo nuevo) y sus 10 inversores (Buffett, Druckenmiller, Burry…). `dev` sigue con sus 12 de ejemplo hasta que el backend cargue el contenido real; el front no cambia.

## La columna de la portada (2026-12-27)

Juan probó tres opciones en la demo y eligió las tres juntas, con el banner primero: el banner de Season Tokens, "¿Cuál de ellos eres?" (un "?" por inversor) y cuántos ya lo hicieron con los que más salen. Lo último no existe en el backend: es P-075, mockeada. Achicadas para que no haya scroll en 900 px de alto.

El banner trae su botón de cliente y dejó a `/quiz` en 205,0 KB: Juan subió el tope de 205 a 206 KB (`seo.md`; la guía pide que lo apruebe el PO).

## Debajo del panel en las preguntas (2026-12-27)

Quedaba blanco debajo del panel. Primero probamos el avance por sección, pero repetía la barra de arriba de la pregunta: Juan lo descartó. Después probamos "Cómo responder" con el banner de Season Tokens debajo, pero la columna medía 1094 px y daba scroll: quedó solo "Cómo responder" (QZ-23).

## El ranking del resultado en la columna (2026-12-27)

La página del resultado era larga y el ranking quedaba al final. Desde `lg` va en la columna derecha, sin el banner de Season Tokens (Juan); debajo de `lg` sigue en la página. Debajo del ranking, "Quién ya lo hizo", la tarjeta de la portada. Para que no haya scroll en 900 px, la foto del inversor bajó de 168 a 120 px y las dimensiones van más juntas.

## Qué falta para salir al público

1. **El contenido** (backend): las 50 preguntas, las dimensiones y los inversores reales, con sus textos en es, en y pt, sus fotos (dominio de imágenes del backend) y la licencia de cada una. El front no cambia: toma lo que mande.
2. **Prender el flag** en producción (`QUIZ_ENABLED=true` en Vercel), cuando el contenido esté.
3. **Prueba manual contra `dev`** (Juan, con una cuenta de prueba): el recorrido entero, la pista y el paso del perfil.
4. Revisión de producto de las traducciones a pt (TODO(i18n) en el PR).
5. Cerrar MVP-631 en Jira al mergear.

## Deuda conocida

- Del `ui-reviewer`, sin aplicar: el rótulo en mayúsculas (`type-meta font-semibold tracking-[0.06em] uppercase`, `EYEBROW` en el cuestionario) y el "?" de 26 px se repiten en el cuestionario y el onboarding: sería un token tipográfico nuevo (`type-`), a decidir con diseño. Algunos tests miran clases (`mystery-mark`, `dimension-compare`).

- Las píldoras del feature (`pills.ts`) están copiadas del onboarding, fuera de `Button`/`cva`, como allá.
- Los perfiles de los inversores del mock son inventados (para que el resultado varíe); los reales los calcula el backend.
