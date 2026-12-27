# El cuestionario del gran inversor — Design

> **Estado:** aprobado (Juan, 2026-12-26: "dale"), sobre `requirements.md` aprobado. MVP-631. **Las preguntas, las opciones y los inversores vienen del backend** (D-01 y `tasks.md`).

## 1. Arquitectura

- **Un feature nuevo, `src/features/quiz/`**, con su `index.ts`. No es parte de `auth` (el onboarding) ni de `communities` (el perfil): tiene sus rutas, su página y sus estados.
- **Los features no se importan entre sí** (`structure.md`). Las dos entradas (QZ-14, QZ-15) viven en sus features y solo necesitan dos cosas compartidas, que van en `src/lib` y `src/i18n`:
  - `src/i18n/quiz-path.ts`: el segmento por idioma (`quiz`, `cuestionario`, `questionario`) y `quizPath(locale)`, como `settings-path.ts`.
  - `src/lib/quiz-flag.ts` (`server-only`): `isQuizEnabled()`, que lee el flag (§ 3).
- **Lectura en el servidor, escritura por Server Actions** (`api-integration.md`). El navegador nunca llama a la API.

```
src/features/quiz/
├── components/
│   ├── quiz-view.tsx            # Server: lee el contenido y el avance, elige la pantalla
│   ├── quiz-runner.tsx          # 'use client': portada → preguntas → resultado
│   ├── quiz-cover.tsx           # La portada (QZ-03)
│   ├── quiz-question.tsx        # Una pregunta (QZ-05 a QZ-07)
│   ├── quiz-sections.tsx        # La barra por secciones (QZ-05)
│   ├── quiz-preview-card.tsx    # El adelanto (QZ-09)
│   ├── quiz-result.tsx          # El resultado (QZ-11 a QZ-13)
│   ├── investor-portrait.tsx    # La foto (borrosa o nítida) o el "?" sepia (Q3)
│   ├── dimension-compare.tsx    # Tus dimensiones al lado de las del inversor
│   └── similarity-ranking.tsx   # Los 5 más parecidos
├── actions/
│   ├── save-quiz-answer.action.ts
│   └── restart-quiz.action.ts
├── lib/
│   ├── quiz-api.ts              # server-only: GET /quiz, GET/PUT/DELETE /users/{id}/quiz + mappers
│   └── quiz-progress.ts         # Puro: la pregunta donde retomar, la anterior, el número
├── schemas/
│   └── quiz-answer.schema.ts
├── quiz.types.ts
└── index.ts
```

## 2. Contrato (backend, 2026-12-23 § 5.6, y `GET /quiz` de `dev` leído el 2026-12-26)

Se copia al snapshot `docs/references/api/E01-identidad-y-cuenta.md` (§ El cuestionario), que hoy solo nombra las rutas.

### `GET /api/v1/quiz?locale=` (público)

```jsonc
{
  "dimensions": [
    { "slug": "risk", "name": "Riesgo", "leftLabel": "Prudente", "rightLabel": "Audaz" },
  ],
  "questions": [
    {
      "id": "uuid",
      "position": 1,
      "dimension": "risk",
      "kind": "LIKERT", // el único en dev; se aceptan otros (ver abajo)
      "text": "Una caída del 30 % no me haría vender.",
      "options": [{ "id": "uuid", "text": "Nada de acuerdo" }], // sin lo que vale cada una
    },
  ],
  "investors": [{ "slug": "string", "name": "string", "description": "string" }], // sin perfil ni foto
}
```

- `kind` se lee como texto (`z.string()`), no como enum: la pantalla es la misma para todos (una lista de opciones), y un tipo nuevo del contenido final no rompe la página. Ninguna lógica depende de él.
- Las preguntas se ordenan por `position`. Una pregunta mal formada se descarta con `keepValidItems` y se reporta (`api-integration.md § Listas`); si no queda ninguna, la página muestra el error (§ 6).
- `investors` no se usa en esta entrega (el resultado trae lo suyo); el esquema lo acepta.

### `GET /api/v1/users/{userId}/quiz` (la sesión)

```jsonc
{
  "answered": 12,
  "total": 50,
  "answers": [{ "questionId": "uuid", "optionId": "uuid" }],
  "preview": { "pct": 71, "blurLevel": 2, "photoUrl": "string | null" } | null, // desde la 5.ª, hasta terminar
  "result": {
    "investor": { "slug", "name", "description", "photoUrl": "string | null", "photoLicense": "string | null" },
    "pct": 88,
    "you": { "risk": 70 },               // 0..100 por dimensión
    "investorProfile": { "risk": 80 },
    "ranking": [{ "slug", "name", "pct" }], // los 5 más parecidos
    "completedAt": "ISO 8601"
  } | null
}
```

- **`PUT`**, mismo path, con `{ answers: [{ questionId, optionId }] }`: agrega o cambia, sin borrar las que no vienen, y responde lo mismo. `422 INVALID_ANSWER` con `index`; `422 VALIDATION_ERROR` si `answers` está vacío.
- **`DELETE`**: empieza de nuevo, `204`.
- `photoUrl` se acepta solo del dominio de imágenes del backend (`REMOTE_IMAGE_HOSTS`, como las fotos de perfil); otra URL se toma como `null` y se reporta. `photoLicense` es texto plano.
- `preview` y `result` pueden faltar o venir `null`: los dos se leen como opcionales.

### Tipos de dominio (`quiz.types.ts`)

- `QuizContent { dimensions: Dimension[]; questions: QuizQuestion[] }`, con `QuizQuestion { id; dimension; text; options: { id; text }[] }` ya ordenadas.
- `QuizProgress { answered; total; answers: Record<questionId, optionId>; preview: Preview | null; result: QuizResult | null }`.
- `Preview { pct; blurLevel: 0 | 1 | 2 | 3; photoUrl: string | null }`.
- `QuizResult { investor: { name; description; photoUrl; photoLicense }; pct; you; investorProfile; ranking: { slug; name; pct }[] }`. El avance llega también en la respuesta del `PUT`, que no trae el contenido: por eso `compareDimensions` (`quiz-progress.ts`, puro) junta `you` e `investorProfile` con los nombres de `dimensions` en la pantalla del resultado, en el orden del contenido. Una dimensión que falta en uno de los dos no se muestra (T-03).

## 3. El flag (Q5)

- `QUIZ_ENABLED` en `serverEnvSchema`: `'true' | 'false'`, opcional. Sin valor: **prendido en `development` y `preview`, apagado en `production`**. `isQuizEnabled()` resuelve eso.
- Va en `src/env.ts` (`runtimeEnv`) y en `.env.example`, con su explicación.
- **Apagado:** la página llama a `notFound()`; `loadOnboardingStep` no manda el dato del cuestionario (la pista queda como hoy, QZ-16); el perfil no pide el avance ni suma el paso. Ninguna parte del sitio enlaza a la página.
- Prenderlo en producción es cambiar la variable en Vercel cuando el PO y legal aprueben el contenido.

## 4. La página (QZ-01 a QZ-04)

- **Tres carpetas, una vista**, como Ajustes: `src/app/[locale]/quiz`, `cuestionario` y `questionario`, cada una con su `page.tsx` que llama a `checkQuizSegment` (el segmento de otro idioma redirige con 308 al del idioma) y dibuja `QuizView`.
- **Fuera de `(main)` y sin `loading.tsx`**, como `/onboarding`: resuelve la sesión y el flag antes de mandar nada, así el 404 y la redirección son reales (`i18n.md § 404`).
- **Sin sesión:** `redirect` a `/login?next=<la página>` (Q11, como `/onboarding`).
- `noindex` (`robots: { index: false }`): es personal y, mientras el flag esté apagado, no existe.
- **Dentro del shell, a lo ancho de la columna central**, como `/onboarding`: la columna izquierda plegada con `LeftColumnScope` (como crear post). **La columna derecha muestra el adelanto** (Juan, 2026-12-27: vacía no tenía sentido): `@right/{quiz,cuestionario,questionario}` dibuja `QuizRight` (servidor), que con el flag, sesión y avance pone en `RightColumn` el panel `QuizAside`, oscuro (`bg-foreground`) como el del onboarding, con la foto del inversor en misterio, el adelanto (o el "?" y "Desde tu 5.ª respuesta…" antes) y cuántas van. Sin flag, sesión o avance, la columna de siempre. En la portada y con el resultado, el panel no está: la portada tiene su propio "?" y el panel llega con la primera pregunta. En su lugar (QZ-22), la portada muestra el banner de Season Tokens, `QuizInvestorsCard` (un "?" por inversor: `investorCount` del contenido, nunca los nombres, que viajarían al navegador) y `QuizStatsCard` (`getQuizStats`, P-075, cacheado por pedido); el resultado, su ranking (`SimilarityRanking` con `variant="aside"`, del `ranking` que el runner publica en `QuizLive`) y debajo `QuizStatsCard` (la prop `result`), sin el banner, y en la página el ranking queda solo debajo de `lg`. El banner lo pone la ruta `@right/quiz` (un feature no importa a otro) y `QuizRight` lo recibe por props; las otras dos rutas reexportan esa página. Las tarjetas son compactas (`ASIDE_CARD`) para que la columna entre en 900 px de alto. Si las estadísticas fallan, su tarjeta no aparece (sección secundaria). El panel sabe la pantalla porque el runner la publica junto al avance (`screen` en `QuizLive`); al llegar, la toma de `initialScreen`. El avance lo pide con `cache` de React, así la página y la columna hacen un solo pedido. En las preguntas, debajo del panel (QZ-23), `QuizTipsCard` ("Cómo responder", solo texto: la dibuja el servidor, con los minutos de `quizMinutes`), por la prop `question`. El banner ahí no entraba en 900 px de alto. En la página la tarjeta del adelanto queda solo debajo de `lg` (`lg:hidden`), donde no hay columna derecha.
- **El panel sigue a las respuestas sin pedir nada:** la columna es otra entrada y no comparte estado con la página, así que `QuizRunner` publica su avance en un store de módulo (`lib/quiz-live.ts`, `useSyncExternalStore`) y lo borra al irse; el panel arranca con lo que trajo el servidor y después toma lo publicado. "Pantalla completa" en la simulación es un cuadro que tapa el sitio; acá la página es el foco y la barra superior sigue (buscar, avisos). Ver D-03.
- `QuizView` (servidor) pide en paralelo el contenido y el avance:
  - Si el contenido falla, el estado de error de la página (contenido principal: `getOrThrow`, `error.tsx`).
  - Si el avance falla, se arranca como si no hubiera respuestas pero sin guardar a ciegas: la primera respuesta lo vuelve a pedir (lo devuelve el `PUT`).
  - Elige la pantalla inicial: el resultado si `result`; la pregunta donde retomar si hay respuestas (QZ-04); la portada si no.

## 5. Componentes

### `QuizRunner` (cliente)

- El estado: `screen` (`cover` | `question` | `result`), el índice de la pregunta, `answers` (lo guardado), `preview` y `result`. Lo inicial viene del servidor.
- **Avanzar (QZ-06):** al elegir, se marca la opción, se llama a `saveQuizAnswer` y, si sale bien, se espera **350 ms** desde el toque (para ver lo elegido; si el servidor tardó más, sin espera extra) y se pasa a la siguiente sin responder. El estado nuevo (`preview`, `result`, `answered`) es el que devuelve el `PUT`.
- Con `result`, pasa a la pantalla del resultado.
- **Mientras guarda,** las opciones quedan `aria-disabled` (sin doble envío, `security.md § 7`) y "Atrás" también.
- **Al fallar,** la pregunta se queda con lo elegido y el error arriba (`role="alert"`), con "Reintentar": un grupo de radios no avisa cuando se toca la opción que ya está elegida (lo encontró el `ui-reviewer`). Elegir otra también guarda.
- **"Atrás" (QZ-07):** la pregunta anterior en orden, con su respuesta marcada. En la primera no aparece. Una pregunta ya respondida muestra "Siguiente", que pasa a la que sigue sin guardar (por lo mismo: tocar la respuesta marcada no hace nada).
- **Los porcentajes** con `useFormatter` (`style: 'percent'`): "64 %" en es, "64%" en en y pt. El adelanto se anuncia al cambiar (`aria-live="polite"`), porque el foco ya está en la pregunta siguiente.
- **El foco (QZ-17):** al cambiar de pregunta, el título de la pregunta nueva (`tabIndex={-1}`), como los pasos del onboarding.
- **Al salir después de guardar** (D-05), `router.refresh()` una vez: vacía el caché del router.

### `QuizQuestion`

- Como la pantalla de 50 preguntas de la simulación (Juan, 2026-12-26). Arriba, "← Tu perfil" (QZ-08, a `/user/<username>`, también "seguir después") y, a la derecha, "N preguntas · unos M minutos" o "Guardado · N de M".
- **La barra por secciones (QZ-05):** `QuizSections`, con `quizSections` (`lib/quiz-progress.ts`): un segmento por tramo seguido de preguntas de una dimensión, en el orden del backend (`dev` las manda agrupadas; una dimensión que vuelve más adelante es otro segmento), con el nombre que manda el backend. Cada segmento se llena con lo respondido de su tramo; el nombre de la actual va en negro. A 360 px no entran los nombres: solo el de la actual, debajo de la barra. Para el lector de pantalla es una sola barra de avance, "Pregunta N de M". Ya no usa `StepProgress`, que queda en `components/molecules` para el onboarding.
- Debajo, la tarjeta del adelanto, y la pregunta: "PREGUNTA N DE M" en mayúsculas (`EYEBROW`) sobre el texto.
- `ChoiceGroup` (molécula del sitio) con `size="list"`: cajas de 48 px una debajo de la otra, con radio de 12 px y borde suave, como la simulación (la variante nueva reemplaza a la prop `columns`), la pregunta como rótulo (`labelledBy`). Las opciones de una escala van en el orden del backend.
- Abajo, "Anterior" (deshabilitado en la primera) y, en una pregunta ya respondida, "Siguiente".

### `QuizPreviewCard` (QZ-09)

- Desde que llega `preview`. La tarjeta oscura de la simulación: `InvestorPortrait` (56 px) y "Te pareces en un N % a este inversor" con "Respondé más para verlo mejor". El número se anima al cambiar (`animate-count-up`, ya existe).

### `InvestorPortrait` (Q3)

- Con `photoUrl`: `next/image` redondo, sepia (`sepia` de Tailwind) como la simulación; el borroso viene hecho del backend (no se agrega `blur`).
- Sin foto: el "?" sepia. `MYSTERY_MARK` vive en el feature `auth`: se sube a `src/components/ui/mystery-mark.tsx` (átomo de marca, como `asinko-logo`), y el onboarding lo importa de ahí. Ver D-02.
- Decorativo en el adelanto (`aria-hidden`); en el resultado, `alt` con el nombre del inversor.

### `QuizResult` (QZ-11 a QZ-13)

- El inversor: `InvestorPortrait` grande (168 px, nítido), el nombre como `h1`, la descripción y el porcentaje. La licencia de la foto debajo, en `type-caption`.
- `DimensionCompare`: una fila por dimensión con sus dos extremos (`leftLabel` y `rightLabel`), tu punto y el del inversor sobre la misma línea, y los valores en texto para el lector de pantalla ("Tú: 70. Warren Buffett: 80.").
- `SimilarityRanking`: los 5 con su porcentaje; el primero es el resultado.
- "Rehacer el cuestionario" abre una confirmación (`AlertDialog` de shadcn, como salir de un grupo; el botón de confirmar no la cierra, para que el error quede adentro): sí borra (`restartQuiz`) y va a la primera pregunta. "Ver mi perfil".
- El aviso de juego al pie.

### Las entradas

- **La pista del onboarding (QZ-14):** `loadOnboardingStep` (paso `questions`) suma `quiz: { total } | null` cuando el flag está prendido; `total` sale de `GET /users/{id}/quiz`. `HintCard` recibe `quiz`: con valor, la frase "Para saberlo, completa el cuestionario desde tu perfil, cuando quieras." y la caja "Cuestionario completo · N preguntas · unos 10 minutos", que es un link a la página (con `quizPath`). En la página `/onboarding`, lo mismo desde su vista de servidor.
- **"Completa tu perfil" (QZ-15):** `ProfileShowcase` pide el avance (`getQuizStatus` en `communities/lib`, con su propio esquema mínimo de `answered`, `total` y si hay `result`) solo con el flag prendido y en el propio perfil, como `hasPendingAnswers`. `profileSteps` suma el paso `quiz` mientras no esté terminado, con un link a la página en lugar de abrir el modal: después de "Seguir a alguien" y, ya empezado, primero (lo encontró el e2e: "Seguir después" lleva al perfil y la tarjeta muestra solo los primeros pasos pendientes, así que el cuestionario a medias quedaba fuera de la vista).
- `getQuizStatus` duplica una lectura que también hace `quiz-api.ts`, a propósito: los features no se importan (regla de tres: es la segunda).

## 6. Estados y errores

| Caso                     | Qué se ve                                                                       |
| ------------------------ | ------------------------------------------------------------------------------- |
| Flag apagado             | 404                                                                             |
| Sin sesión               | Redirección a entrar, y vuelve                                                  |
| El contenido no carga    | `error.tsx` con reintentar                                                      |
| El contenido llega vacío | "El cuestionario no está disponible ahora", con "Ver mi perfil"                 |
| Guardar falla            | La pregunta con lo elegido y "No pudimos guardar tu respuesta. Probá otra vez." |
| `422 INVALID_ANSWER`     | El mismo mensaje (el contenido cambió): se recarga el contenido al reintentar   |
| `401` al guardar         | El modal de cuenta (`api-integration.md`)                                       |
| Rehacer falla            | El resultado sigue, con el error en la confirmación                             |

## 7. Movimiento (QZ-18)

Con los tokens que ya existen (`design-system.md § Movimiento`, los del onboarding):

- La pregunta nueva entra escalonada (`stagger`, con `key` por pregunta): el número y el texto, después las opciones, una tras otra (otro `stagger`), como `.st` de la simulación.
- Al llegar desde la portada, "← Tu perfil" y la barra entran escalonados una vez; quedan quietos mientras cambian las preguntas.
- Cada segmento de la barra crece desde vacío al llegar (`animate-progress-grow`) y después sigue cada respuesta con su transición.
- La tarjeta del adelanto entra con `animate-pop-in` la primera vez; el número, `animate-count-up`.
- El resultado: el retrato con `animate-emblem-in`, el resto con `stagger`.
- Sin tokens nuevos.

**El alto (Juan, 2026-12-27):** desde `md`, la página ocupa el alto de la pantalla bajo la barra superior, como el modal del onboarding: arriba "← Tu perfil", la barra y el adelanto; la pregunta en el medio del espacio que queda; "Anterior" y "Siguiente" abajo, con el aviso de juego. Desde `lg` la página arranca a la altura de la primera tarjeta de la columna derecha, no 50 px más abajo (Juan, 2026-12-27). La portada empieza arriba, y debajo de "Empezar" lista las dimensiones con sus dos extremos (`quiz.cover.discover`): centrada flotaba, y arriba sola dejaba vacío el resto (Juan, 2026-12-27). En un teléfono el contenido ya es más alto que la pantalla: sigue el scroll.

## 8. Peso (QZ-20)

- La página es una entrada nueva: se suma a `e2e/performance.spec.ts`. `QuizRunner` y sus pantallas viajan solo ahí.
- Las entradas: la caja de la pista va en el chunk diferido del modal (como la pista) y el paso del perfil es una fila más de la lista que ya existe. No deben sumar a las otras rutas; se mide antes y después.
- El panel de la columna derecha y las dimensiones de la portada suman 1,5 KB a `/quiz` (202,7 → 204,2 KB); no toca las otras rutas.
- `zod` no llega al navegador: los esquemas viven en `lib` y `actions` (servidor).

## 9. Mocks

- `src/mocks/quiz.ts` con el contenido de la simulación del onboarding: 50 preguntas en 5 bloques de 10, una dimensión por bloque, y sus 10 inversores con sus perfiles. Reemplazó al contenido de ejemplo de `dev` (12 preguntas con `[ejemplo]`) para que la demo se vea como el producto (Juan, 2026-12-27). Las preguntas van en español en los tres idiomas, como hace `dev`; la escala y las dimensiones, traducidas. Cada opción lleva lo que vale (una pregunta puede ir al revés o tener opciones propias), y un estado en memoria por usuario, como el onboarding. El cálculo del adelanto y del resultado copia la fórmula del backend (§ 5.6). Sin fotos: el "?" sepia.
- Las rutas, `implemented: true` (las tiene `dev`): con `API_MOCKS=missing` van al backend.
- `fixtures.test.ts` valida cada handler contra su esquema. Los mocks simulan `401`, `422 INVALID_ANSWER` y el `DELETE`.
- `pnpm api:smoke` suma `GET /quiz` con el mismo esquema.

## 10. Decisiones

- **D-01. El texto de la pregunta lo trae el backend; los textos de la interfaz, `messages/`** (namespace `quiz`, en `CLIENT_NAMESPACES`). El contenido de ejemplo tiene "[ejemplo]": así se ve en desarrollo, a propósito.
- **D-02. Lo compartido sube a `components/`:** la barra de pasos (`molecules/step-progress`) y el "?" sepia (`ui/mystery-mark`). El onboarding cambia sus imports en el mismo PR, sin cambiar lo que se ve.
- **D-03. En el shell, no un cuadro encima.** La simulación lo muestra como un cuadro a pantalla completa porque es un prototipo de una sola página. Una página propia se puede compartir, retomar y volver con "atrás"; la barra superior queda para no encerrar a la persona durante 10 minutos.
- **D-04. Una respuesta por request.** El `PUT` acepta varias, pero guardar una por vez es lo que permite "Seguir después" sin perder nada (Q7).
- **D-05. El caché del router se vacía al salir, no en cada respuesta.** El router guarda 30 s una página visitada (`staleTimes`, `specs/feed-navigation` FN-04): volver antes al cuestionario lo mostraba como llegó, en la portada y sin las respuestas de después (lo encontró el e2e). `revalidatePath` en la action volvería a dibujar la página en cada respuesta: dos `GET` más por respuesta, que con alguien rápido se acercan al límite de 60 por minuto (`specs/rate-limit-ip`). `QuizRunner` llama a `router.refresh()` al desmontarse si guardó algo: un pedido de la página de destino.

## 11. Tests (QZ-21)

- **Unitarios:** `quiz-api` (esquemas, mappers, foto de otro dominio, pregunta mal formada), `quiz-progress` (retomar, anterior, última), las dos actions (sesión, input inválido, `userId` de la sesión), `isQuizEnabled` (los tres entornos y la variable), cada componente (portada, pregunta con avance y error, adelanto con y sin foto, resultado con confirmación, retrato), `HintCard` con y sin `quiz`, `profileSteps` con el paso.
- **e2e (`e2e/investor-quiz.spec.ts`), contra los mocks:** empezar, responder hasta el adelanto, "Seguir después" y retomar en la misma pregunta, terminar y ver el resultado, rehacer con confirmación; la entrada desde la pista y desde el perfil; el 404 con el flag apagado; mobile y desktop, en es y pt, con axe.
