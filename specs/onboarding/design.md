# Onboarding guiado — Design

> **Estado:** aprobado por el Tech Lead el 2026-12-14 ("dale"), con D-06 y D-07. Sigue a `requirements.md` (aprobado el 2026-12-13).

## 1. Recorrido

```
Bienvenida (AU-11) ──► /onboarding?next=<destino>
                         │  paso 1  ?step=interests            (chips)
                         │  paso 2  ?step=groups&topics=a,b    (Unirse)
                         │  paso 3  ?step=people&topics=a,b    (Seguir)
                         └─► completeOnboarding ──► <destino> (perfil o la página, specs/signup-landing)
```

- **Cada paso es una URL.** "Atrás" del navegador vuelve al paso anterior con lo elegido (OB-02), un paso se puede recargar, y el perfil abre uno directo (OB-13).
- **`next`** es el destino que hoy calcula la bienvenida. Se pasa de paso en paso y se valida con `safeNext` (solo rutas internas, `security.md § 5`).
- **`topics`** son los intereses elegidos, en la URL y no en una cookie: no son sensibles, y así "Atrás" y recargar los conservan. Se validan con zod: slugs `[a-z0-9-]`, sin repetir, hasta 20.

## 2. Ruta

`src/app/[locale]/onboarding/page.tsx`, igual que `/welcome`:

- **Fuera de `(main)` y sin `loading.tsx`.** Redirige antes de mandar nada:
  - sin sesión, a `/login?next=`;
  - sin username, a `/welcome?next=` (OB-03).
- **Misma URL en los tres idiomas** (`/es/onboarding`), como `/welcome`. No va en `pathnames`.
- **`noindex`**, con el título del paso en `generateMetadata`.
- **Se puede abrir a mano** con cualquier cuenta. Q5 dice que nunca se abre **solo**, no que esté prohibido: desde el perfil se entra a propósito (OB-13).
- **`page.tsx` solo compone:** lee `step`, `topics` y `next`, pide los datos del paso y arma la vista.

## 3. Entrada desde la bienvenida (OB-01)

Hoy la bienvenida termina en dos lugares. Los dos pasan a ir a `/onboarding?next=<destino>`:

| Dónde                                                   | Hoy                                                                   | Con onboarding                                                                                                   |
| ------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Página `/welcome` (`page-forms.tsx`, `WelcomePageForm`) | `goTo(hasNext ? next : perfil)`                                       | `goTo(/{locale}/onboarding?next=<ese destino>)`                                                                  |
| Modal (`auth-gate-forms.tsx`, `finish`)                 | `router.push(perfil)` sin acción pendiente; si no, `router.refresh()` | `router.push('/onboarding?next=<perfil>')`, o `next=<la página actual con su query>` si había una acción (SL-03) |

- **Solo la bienvenida lleva al onboarding.** Entrar con una cuenta que ya tiene perfil no pasa por la bienvenida (SL-06), y así ninguna cuenta vieja lo ve sola (Q5).
- **La ruta del onboarding va escrita como texto**, igual que hoy la del perfil (comentario en `auth-gate-forms.tsx`). Importarla sumaría su chunk a la lista del modal en todas las páginas (presupuesto de JS, `seo.md`).

## 4. Pasos

### Paso 1: Intereses (OB-04, OB-05)

- **Un `<form method="get">`** con un checkbox por tema, que se ve como un chip: borde `--input`, y elegido `bg-primary text-primary-foreground` con un ✓. Funciona sin JavaScript, y el lector de pantalla anuncia "elegido" porque es un checkbox nativo.
- **"Continuar"** manda `step=groups&topics=…`. Solo con un poco de JavaScript se deshabilita mientras no hay ningún tema (`aria-disabled` y un aviso). Sin JavaScript, mandarlo vacío es igual que "Omitir".
- **"Omitir"** es un link a `step=groups`, sin `topics`.
- **Nombre de cada tema:** `messages/*.json` → `onboarding.topics.<slug>`. Si el slug no tiene traducción, se muestra el `name` del backend (Q4). `t.has()` decide cuál usar.

### Paso 2: Grupos (OB-06 a OB-08)

- **Los datos:** `GET /onboarding/suggestions?interests=<topics>&communities=12&users=0`, pedido en el servidor.
- **Cada fila** es un `OnboardingGroupRow` del feature, con la forma de las filas de la búsqueda (`specs/search-groups`):
  - avatar, `#handle`, descripción en 2 líneas y miembros;
  - Unirse con `MembershipToggle`, del feature: la píldora negra del Home, que pasa a "Unido" y vuelve a Unirse al tocarla. No es el `JoinButton` porque ese refresca la página al unirse, y las sugerencias del backend dejan afuera lo que ya sos miembro: la fila desaparecería bajo el dedo (visto en `asinko-app`, 2026-12-14).
  - La fila no es un link: abrir el grupo sacaría a la persona del onboarding a mitad de camino.
- **Ningún grupo viene unido de antemano.**
- **"Te uniste a N":** un contador cliente chico que escucha el estado compartido de membresías (`useJoined` de `organisms/join`) y se anuncia con `aria-live="polite"`.
- **Salir** desde "Unido" sale de una vez, **sin la ventana de confirmación** del resto del sitio (D-07).
- **Sin sugerencias o con error:** `EmptyState` con "Continuar". Es una sección secundaria: el error no tira la página.

### Paso 3: Personas (OB-09, OB-10)

- **Los datos:** `GET /onboarding/suggestions?interests=<topics>&communities=12&users=8`. El backend elige a las personas entre las que más publicaron en los grupos sugeridos para esos temas.
- **Cada fila** tiene foto, nombre visible o `@username`, titular en una línea y el % de acierto con el color de su tramo (como `FollowRow`). Al lado, "Seguir" con el mismo `MembershipToggle` del paso 2: seguir es unirse a su canal personal, igual que en el resto del sitio, y el backend también deja afuera de las sugerencias a quien ya seguís.
- **"Terminar"** llama a `completeOnboarding`. **"Omitir"** hace lo mismo.

### Arriba, en todos los pasos (OB-02)

- **"Paso N de 3"** con una barra `role="progressbar"`, como la de "Completá tu perfil".
- **"Atrás"** (link al paso anterior) desde el paso 2.
- **"Saltear todo"** (`completeOnboarding`).

## 5. Salida (OB-11, OB-12)

**`completeOnboarding`** (`features/onboarding/actions/complete-onboarding.action.ts`) es una Server Action que se usa como `action` de un `<form>`, así funciona sin JavaScript:

1. **Valida `next`** con `safeNext`.
2. **Verifica la sesión.** Sin sesión, lleva a `/login`.
3. **Marca el onboarding:** `PATCH /users/{viewer.id}` con `{ userId, onboardingCompleted: true }`. El `userId` sale de la sesión.
4. **Si el `PATCH` falla, sigue igual:** el error lo reporta el cliente de la API y no traba a nadie (OB-11).
5. **Redirige a `next`.**

Lo hecho en el camino ya quedó guardado en cada toque, porque unirse y seguir son acciones sueltas (OB-12).

## 6. En el perfil (OB-13, OB-14)

`profileSteps` suma dos pasos **al principio** (D-06), así son los dos que muestra la tarjeta mientras falten:

| Paso     | Hecho cuando                                                                                      | Botón                                                                  |
| -------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `groups` | integra 3 grupos o más (`GET /communities?mine=true&type=SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC`) | "Unite a grupos (1 de 3)" → `/onboarding?step=interests&next=<perfil>` |
| `people` | sigue al menos a una persona (`followingCount > 0`)                                               | "Seguí a alguien" → `/onboarding?step=people&next=<perfil>`            |

- **El conteo de grupos se pide solo en tu propio perfil.** Es un pedido más, y solo hace falta saber si son 3 o más: la primera página alcanza.
- **Si el pedido falla, el paso se trata como hecho:** no se ofrece algo que no se pudo verificar.
- **La tarjeta pasa a tener 10 pasos.** Ocultarla y que desaparezca con todo completo funcionan como hoy (PS-03).
- **`followingCount` cuenta solo personas:** verificado en el código del backend (`dev`, 2026-12-14), cuenta las membresías en canales personales, sin el propio.

## 7. Datos

### Contrato (`src/lib/api/contract/`)

- **`users.ts`:**
  - `onboardingCompletedAt: z.iso.datetime().nullable().optional()` en `userSchema`;
  - el cuerpo del `PATCH` acepta `onboardingCompleted: boolean`.
- **`communities.ts` o un `onboarding.ts` nuevo:**
  - `interestSchema = { slug, name }` y la lista `{ items }`;
  - `suggestedUserSchema = { id, username, displayName, avatarUrl, headline, accuracyRate }`.
  - Las listas aceptan ítems desconocidos y se filtran con `keepValidItems` (`api-integration.md § Listas`).

### Feature `src/features/onboarding/`

```
features/onboarding/
├── actions/complete-onboarding.action.ts
├── components/  onboarding-view, onboarding-header, interest-chips, onboarding-group-row,
│                onboarding-person-row, joined-count
├── lib/onboarding-api.ts      # getTopics(), getGroupSuggestions(), getPeopleSuggestions(): mapper a dominio
├── schemas/onboarding-params.schema.ts   # step, topics
├── onboarding.types.ts        # Topic, GroupSuggestion, PersonSuggestion
└── index.ts
```

- **No importa de otros features** (`structure.md`): usa `JoinButton`, `UserAvatar`, `EmptyState` y `joinCommunity` de `components/` y `lib/`.
- **Los pasos del perfil viven en `features/communities`** (`profile-steps.ts`, `profile-checklist.tsx`). Ahí, la ruta del onboarding va escrita como texto.

### Mocks (`src/mocks/`)

| Ruta                                 | `implemented`    | Qué                                                       |
| ------------------------------------ | ---------------- | --------------------------------------------------------- |
| `GET /api/v1/interests`              | `true`           | Los 13 temas de `dev`.                                    |
| `GET /api/v1/onboarding/suggestions` | `true` (ya está) | Filtra por `interests` y devuelve personas con `users>0`. |
| `PATCH /api/v1/users/{userId}`       | (ya está)        | Acepta y devuelve `onboardingCompletedAt`.                |

### Snapshot y propuesta

- **E01:** sumar `GET /interests`, `onboardingCompletedAt` y `onboardingCompleted`.
- **P-065** en `proposals.md`: `GET /interests?locale=en|es|pt` con `name` en ese idioma. No bloquea nada.

## 8. Decisiones

| #    | Decisión                                                                              | Por qué                                                                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01 | Una página con el paso y los temas en la URL, renderizada en el servidor              | "Atrás" y recargar funcionan sin estado en el cliente, cada paso pide sus datos en el servidor y el peso en el navegador es solo el de los botones.                                                        |
| D-02 | Formularios nativos (`GET` para los temas, Server Action para terminar)               | Funciona sin JavaScript y con teclado, sin `react-hook-form` ni zod en el cliente (`seo.md`: zod viaja entero).                                                                                            |
| D-03 | Feature propio `onboarding`                                                           | Tiene su ruta, sus datos y sus acciones. `interests` es la columna izquierda; mezclarlos lo haría más pesado.                                                                                              |
| D-04 | Filas propias en vez de importar `GroupResult` (búsqueda) o `FollowRow` (comunidades) | Los features no se importan entre sí. Si una tercera pantalla las necesita, se suben a `components/` (regla de tres).                                                                                      |
| D-05 | Nombres de los temas por `slug` en `messages/`, con el del backend como respaldo      | Los tres idiomas ya, sin esperar a P-065.                                                                                                                                                                  |
| D-06 | Los pasos de grupos y personas van primeros en "Completá tu perfil"                   | Son los que llenan "Siguiendo". Con los ocho de hoy delante, alguien que salteó el onboarding no los vería hasta completar la foto y el titular.                                                           |
| D-07 | En el onboarding, salir de un grupo o dejar de seguir no pide confirmación            | Es deshacer un toque de hace segundos, en una lista de sugerencias, como Reddit y X. `security.md § 7` pide confirmar las acciones destructivas: esto es una excepción que el Tech Lead tiene que aprobar. |

## 9. Accesibilidad y diseño

- **Mobile first:**
  - a 360 px, una columna a todo el ancho. Los botones de abajo (`Continuar`/`Omitir`) van **al final del paso, en el flujo de la página**, no fijos: con 12 grupos o 8 personas, una barra fija tapaba filas y sumaba su alto al `scroll-padding` del sitio (cambio de la implementación, 2026-12-14);
  - desde `md`, una tarjeta centrada de 560 px.
- **Tokens del sistema:**
  - chips `rounded-full` con `tap`;
  - filas separadas con borde, sin sombras;
  - la barra de avance en `bg-primary` sobre `bg-muted`.
- **Foco:** al cambiar de paso va al `h1`, que anuncia el título ("¿Qué te interesa?", "Grupos para vos", "Personas que aciertan").
- **Movimiento:** cada paso entra con `animate-fade-up`, que termina al instante con reducir movimiento. Nada más.
- **Textos:** todos en `messages/` (en, es y pt), en un namespace `onboarding`. Los componentes cliente que lo usan se suman a `CLIENT_NAMESPACES`.

## 10. Rendimiento

- **La ruta nueva no toca el layout:** las demás rutas no suman peso. Se suma `/onboarding` a `e2e/performance.spec.ts`.
- **El JavaScript de la página** son los `JoinButton`, el contador y el aviso de "Continuar". Debería quedar por debajo del Home.
- **El perfil propio suma un pedido**, el conteo de grupos, en paralelo con los demás.

## 11. Tests (OB-15, OB-16)

- **Unitarios:**
  - `onboarding-params.schema` (pasos y temas inválidos);
  - `onboarding-api` (mapper, ítems mal formados, error);
  - `complete-onboarding.action` (sin sesión, `next` externo, `PATCH` que falla, `userId` de la sesión);
  - cada componente (chips con teclado, filas, contador, estados vacíos);
  - `profile-steps` (los dos pasos nuevos).
- **e2e** (`e2e/onboarding.spec.ts`), en mobile y desktop:
  - registrarse desde la barra → tres pasos → termina en el perfil;
  - registrarse desde un voto → saltear todo → vuelve a la página;
  - "Atrás" conserva los temas;
  - desde el perfil, "Unite a grupos" abre el paso y vuelve;
  - axe en claro y oscuro, y los tres idiomas.

## Revisión 2: el onboarding en el modal (2026-12-14)

> **Estado:** aprobado el 2026-12-14 ("si"), con D-08 a D-10. Sigue a `requirements.md § Revisión 2`.

### R2-1. Dónde vive

- **El modal de cuenta suma una vista `onboarding`** (`GateView`), después de `profile`. Al elegir el username en el modal, `finish` pasa a `setView('onboarding')` en vez de ir a `/onboarding`.
- **La página `/welcome` sigue terminando en la página `/onboarding`**, que queda como respaldo: links directos, sin JavaScript, y el que viene del registro en página. Igual que `/login`.
- **El organismo** (`auth-gate`) suma `openOnboarding(step)` a `useAuthGate()`: abre el modal en `interests` o `people` sin pasar por el login. Lo usa "Completá tu perfil" (OB-13). No sabe nada de grupos ni personas; solo cambia la vista.
- **El ancho:** la vista `onboarding` usa `md:max-w-xl` (las otras siguen en `md:max-w-sm`). En mobile es la misma hoja de abajo, con `max-h-[92dvh]` y scroll adentro.

### R2-2. D-08: el onboarding pasa al feature `auth`

Los pasos del modal tienen que viajar en el chunk que ya carga el formulario de la bienvenida (OB-15 rev. 2). Ese chunk es de `auth`, y un feature no importa otro (`structure.md`).

- **Se mueve `features/onboarding/` a `features/auth/onboarding/`**. Es la continuación del registro: bienvenida y luego onboarding.
- **La página `/onboarding` usa los mismos componentes**, importados por su ruta: `auth` no tiene `index.ts`, y las páginas importan sus vistas por ruta (`seo.md`).
- **La alternativa descartada:** el layout pasa un componente del feature `onboarding` al modal. Es otra entrada diferida en el manifiesto de todas las páginas, de 0,1 a 0,2 KB, y el perfil tiene 0,3 KB de margen.

### R2-3. Datos y pasos dentro del modal

- **Cada paso es un componente cliente** con los mismos estilos que la página: chips, filas y `MembershipToggle`. El estado (paso y temas elegidos) es `useState` del modal.
- **Los datos los trae una Server Action**, `loadOnboardingStep({ step, topics })`. Devuelve el DTO del paso (`Topic[]`, `GroupSuggestion[]` o `PersonSuggestion[]`), validado con zod y con la sesión verificada adentro. No devuelve UI: una action no puede mandar componentes cliente que el navegador no cargó (`specs/notifications-center § 1`).
- **Mientras carga**, un esqueleto con el alto de la lista. Si falla, los mismos estados vacío y de error de la página.
- **Arriba, lo mismo que en la página:** "Paso N de 3", barra y "Atrás" desde el paso 2. "Saltear todo" no hace falta como botón aparte: es la X del modal (OB-11 rev. 2). El título del paso es el `DialogTitle`, así el lector anuncia cada paso.

### R2-4. Salida

- **"Terminar", "Omitir" en el paso 3 y cerrar el modal** llaman a una action nueva, `finishOnboarding()`. Marca el onboarding y devuelve `ActionResult`; no redirige. La de la página (`completeOnboarding`) sigue igual.
- **Después**, desde el registro, va al destino de siempre (`specs/signup-landing`): el perfil nuevo, o la página con `router.refresh()` si había una acción pendiente. Desde "Completá tu perfil" se queda en el perfil y hace `router.refresh()`, que actualiza la tarjeta.
- **Si la marca falla, sigue igual** (OB-11).

### R2-5. Peso

- **Los pasos van en el módulo diferido de `profile-form`** (mismo `import()`), así no hay entrada nueva en el manifiesto. Si el CI muestra al perfil por encima de 243 KB, se para y se consulta al PO (OB-15 rev. 2).
- **Lo que deja de viajar:** el modal ya no navega a `/onboarding` por texto, y el contador de grupos sigue usando `onboarding.groups`.

### R2-6. Decisiones

| #    | Decisión                                         | Motivo                                                                                                                        |
| ---- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| D-08 | El onboarding pasa a `features/auth/onboarding/` | Para que viaje en el chunk del modal sin importar otro feature. La otra opción suma una entrada diferida en todas las páginas |
| D-09 | Cerrar el modal = saltear todo                   | PO, 2026-12-14. El modal nunca se reabre solo; lo que falte se ofrece en "Completá tu perfil"                                 |
| D-10 | En el modal, los pasos no van en la URL          | Como los pasos del login. La página `/onboarding` sigue teniéndolos                                                           |

## Revisión 3: el onboarding nuevo (2026-12-25)

> Requisitos: `requirements.md § Revisión 3` (OB3-01 a OB3-22). **Aprobado** (Juan, 2026-12-25). Verificado contra `dev` el mismo día: `GET /onboarding/questions?locale=es` responde la forma del § 5.3 del backend, con tres preguntas `[ejemplo]` y la tercera con `showIf` sobre la primera.

### R3-1. Recorrido

```
Registro (modal o /welcome)
  └─ Completa tu perfil (identidad, foto, banner, privado, 18 años)  ← reemplaza la bienvenida
       └─ Preguntas → Pista
            └─ identity REAL:  Personas → Grupos
               identity ALIAS: Grupos → Personas
                 └─ fin: onboardingCompleted = true → destino de siempre (OB-11)
```

- `ONBOARDING_STEPS` pasa de `interests | groups | people` a `questions | groups | people`. La pista no es un paso: es el estado de `questions` después de guardar las respuestas (OB3-07).
- **El orden sale de la identidad** (OB3-09): `stepOrder(identity)` en `lib/onboarding-steps.ts`, una función pura con su test. La barra cuenta "Completa tu perfil" como el paso 1: "Paso 2 de 4" en las preguntas.
- **De dónde sale la identidad:** al venir de "Completa tu perfil", de lo que se acaba de elegir. Al entrar desde el perfil (OB3-19), `loadOnboardingStep` la devuelve con los datos del primer paso (de `GET /users/{userId}`), y el modal la guarda.
- Se borran el paso de temas (`interests-step.tsx`, `topic-chips.tsx`) y `getTopics`. `GET /interests` deja de usarse en el onboarding.
- La página `/onboarding` de respaldo sigue con los mismos pasos, en la URL como hoy (`?step=`), con `questions` en lugar de `interests`. Sin el panel oscuro (es la página de respaldo, sin JavaScript también).

### R3-2. Completa tu perfil (OB3-01 a OB3-04b)

Reemplaza a `profile-form.tsx` en el modal y en `/welcome`. Sigue en `features/auth`.

- **Precargado:** una action nueva, `getSignupPrefill()` (`actions/signup-prefill.action.ts`), con `GET /users/{userId}/signup-prefill`. Reemplaza a `getSuggestedPhoto` y al nombre que hoy se lee de la sesión de Google (AU-23): el backend ya copia el avatar a nuestro storage. Un fallo devuelve `null` y el formulario sigue vacío (OB3-01).
  - Si el backend devuelve `avatarUrl`, la foto se muestra como elegida, sin subirla de nuevo: `createProfile` manda `avatarUrl` en `POST /users` (el contrato lo acepta).
- **Identidad:** un `RadioGroup` de shadcn (Base UI) con "Con tu nombre" y "Con un seudónimo". El esquema (`profile-form.schema.ts`) suma `identity` y hace obligatorio `displayName` solo con `REAL` (`superRefine`). Con `ALIAS`, el campo se oculta pero su valor se conserva en el formulario (OB3-02) y no se manda.
- **Vista previa** (OB3-03): `ProfileCardPreview`, un componente chico del feature (banner, foto, nombre o @usuario), con `useWatch`. No reusa `profile-preview.tsx` de `communities` (los features no se importan entre sí) ni lo sube a `components/`: son 30 líneas con otra forma.
- **Banner** (OB3-04a): `PhotoCropper` suma la prop `aspect` (hoy fijo en 1). El banner se recorta en 5:1 y sale en 2400×480, como "Editar perfil" (`specs/edit-group-preview`). La subida usa `signedImageUpload` de `lib/uploads` con `/uploads/profile-banner`, después de crear el perfil, igual que la foto hoy. **El cropper se carga con `import()` al elegir la primera imagen** (OB3-21).
- **Privado** (OB3-04b): un `Switch` de shadcn. `isPublic: !privado` en `POST /users`. "Editar perfil" (`features/communities/components/edit-profile-dialog.tsx`) suma el mismo `Switch` y lo manda en su `PATCH` (`updateProfile` ya pasa por `PATCH /users/{userId}`). El texto: "Nadie más puede abrir tu perfil".
- **Lo que se manda:** `POST /users` `{ userId, username, identity, displayName?, isPublic, avatarUrl?, ageConfirmed }`. El `userId` sale de la sesión (api-integration.md).

### R3-3. Preguntas y pista (OB3-05 a OB3-08)

- **Datos:** `getOnboardingQuestions()` en `lib/onboarding-api.ts` (`GET /onboarding/questions?locale=`) y `saveOnboardingAnswers()` (`PUT /users/{userId}/onboarding-answers`). Esquemas crudos en `src/lib/api/contract/onboarding.ts`; los ids se validan como UUID antes de mandarlos.
- **Tipos de dominio:** `OnboardingQuestion = { id, text, showIf: { questionId, optionIds } | null, options: { id, text }[] }`.
- **Visibles:** `visibleQuestions(questions, answers)`, pura y con test: una pregunta con `showIf` se ve si la respuesta a `questionId` está en `optionIds`. Al cambiar una respuesta, las que dejan de verse pierden la suya (OB3-05).
- **Componente:** `QuestionsStep` con un `RadioGroup` por pregunta (rótulo = el texto de la pregunta, `fieldset` + `legend`). "Ver mi pista" llama a la action `saveOnboardingAnswers.action.ts`, que valida `{ answers: [{ questionId, optionId }] }` con zod y toma el `userId` de la sesión.
- **Errores:** `422 INVALID_ANSWER` con `index` → la action devuelve `fieldErrors` con el `questionId` de ese índice y el paso marca esa pregunta. Otro error, `ActionResult` con su `errorKey` arriba (OB3-06).
- **La pista:** `HintCard`, el "?" serif negro sobre sepia (`--hint-ink`; Juan, 2026-12-26: negro, no el blanco de la simulación) (`MysteryMark` de `components/ui/mystery-mark.tsx`, el mismo del panel y del cuestionario; sin foto de nadie), la frase, "Pronto podrás descubrir con quién" y el aviso de juego. `suggestedTopics` no se muestra: solo sirve al backend.
- **Movimiento de la simulación** (Juan, 2026-12-26: "es más fluido"): la barra de pasos crece desde el paso anterior y hasta el siguiente (`scaleX`, 300 ms); las preguntas, las filas de grupos y personas, y lo que muestra el panel entran escalonados (`stagger`), y el panel vuelve a entrar en cada paso; los "?" sepia caen uno tras otro con un giro chico (`emblem-stagger`, `animate-emblem-in`), también el grande de la pista y el de su tarjeta; el ✓ de unirte o seguir salta (`animate-check-in`), y las tarjetas del feed y los intereses del panel llegan (`animate-pop-in`). Todo `transform` y `opacity`, con `--ease-out` y la regla global de movimiento reducido.
- **La fila del modal tiene su alto** (2026-12-26, arreglo): `lg:grid-rows-1` en el `DialogContent` del onboarding. Con la fila automática, una lista larga (personas en `dev`, en una pantalla de 700 px) la estiraba, el `h-full` del paso la seguía y "Terminar" quedaba fuera del modal. Lo cubre un e2e a 1366 × 700.
- **La pista ocupa la columna** (Juan, 2026-12-26): en el modal, con la pista, el título y la bajada del paso quedan solo para el lector de pantalla (siguen siendo el nombre del diálogo) y la pista va centrada en el alto que queda, con su título a 36 px y la frase a 17 px desde `lg`. En el panel, el "?" grande y su texto también van centrados.
- **Rehacer** (OB3-07b): a la izquierda de "Continuar" en la pista, con el estilo de "Saltar". Vuelve al estado de las preguntas sin borrar `answers`, y el foco va a la opción elegida de la primera pregunta (el botón sale del DOM). El panel vuelve a la ronda de "?" con "Respondiste N de M".
- **Saltar** (OB3-08) no llama al `PUT`.

### R3-4. Grupos (OB3-10 a OB3-13)

- `getGroupSuggestions()` deja de recibir temas: el backend usa las respuestas guardadas. El crudo suma `reason`, `topics` y `topPost` (§ 5.4 y § 5.5 del backend); el dominio, `match: boolean`, `topics: Topic[]` y `topPost: FeedTeaser | null`.
- **La fila entera es el botón** (OB3-11): `GroupRow` pasa de tener un `MembershipToggle` al lado a ser un `button` con `aria-pressed`, que usa la misma lógica de `membership-toggle.tsx` (unirse y salir al instante, con su anuncio). El ✓ y "Unido" a la derecha.
- **Secciones** (OB3-10): `GroupList` parte por `match`. "Para ti" lleva el subtítulo "Por tu respuesta".
- **Tus intereses** (OB3-12): `interestsOf(joined, groups)`, pura: la unión de `topics` de los grupos unidos en el paso, sin repetir, en el orden en que se unieron. No se pide `GET /users/{id}` en cada toque: el backend calcula lo mismo, y se ve al terminar.

### R3-5. Personas (OB3-14 a OB3-16)

- El crudo suma `identity`, `badges`, `resolvedTheses`, `activeCommunities` y `latestPost`. El dominio: `identity`, `verified: badges.includes('LINKEDIN_VERIFIED')`, `resolvedTheses`, `communities: string[]` y `latestPost: FeedTeaser | null`.
- **Orden** (OB3-14): `orderByIdentity(people, identity)`, pura y estable: los de la misma identidad primero, sin cambiar el orden del backend dentro de cada grupo.
- **Por qué** (OB3-15): `reasonFor(person, joinedSlugs)`: el primer grupo en común → "Publica en #macro, como tú"; sin ninguno, sus dos primeros → "Publica en #macro y #btc". Sin grupos, sin línea.
- **Acierto:** `resolvedTheses >= 5` → "79 % de acierto · 212 tesis"; si no, "Nuevo · 3 tesis resueltas". Con `ICU plural`.
- La fila entera sigue y deja de seguir, como los grupos (el mismo `MembershipToggle` sobre su canal, como hoy).

### R3-6. El panel oscuro (OB3-17, OB3-18)

- `OnboardingAside` (`components/onboarding-aside.tsx`): `aside` `hidden lg:flex`, `bg-foreground text-background` (los tokens invertidos: oscuro en el tema claro y claro en el oscuro, como la simulación), con `aria-label`. El modal del onboarding se ensancha en `lg` para alojarlo (`max-w-[880px]`, la columna del paso queda del ancho de hoy).
- **Contenido por paso:** preguntas → "Tres preguntas, una pista"; grupos y personas → "Tus intereses" (las píldoras de R3-4) y "Tu feed, un adelanto".
- **El adelanto:** `FeedTeaser = { id, title, type, communityHandle, authorHandle, createdAt, meta }`, mapeado de `topPost` y `latestPost`. `teasersOf(...)` ordena por `createdAt` y deja 3. Cada tarjeta: tipo (Post, Tesis o Encuesta), título (si no tiene, solo el tipo), `#grupo` y el dato corto con `useFormatter` ("12 votos · 3 comentarios", "Convicción alta · vence en 30 días", "40 votos"). Son texto, no links: el onboarding no saca a nadie del modal.
- "Tus grupos suman N personas": la suma de `memberCount` de los grupos unidos.
- Sin grupos ni personas: tres esqueletos (`Skeleton`, `bg-background/10`) y la invitación (OB3-18).
- **En mobile** (R3-Q7): sin panel. Las píldoras de tus intereses van en una línea arriba de la lista de grupos.

### R3-7. En el perfil (OB3-19)

- **Falta un dato:** el backend no dice si una cuenta ya respondió las preguntas. **P-074:** `onboardingAnsweredAt: "ISO 8601" | null` en el `User` del dueño (como `onboardingCompletedAt`). Se propone en un archivo de `proposals/` y se suma a `para-backend-2026-12-25.md`.
- Mientras no exista: el paso "Responde 3 preguntas" de "Completa tu perfil" **no se muestra** cuando el campo no viene (con `API_MOCKS=true`, el mock lo trae y se ve). Mostrarlo sin saber molestaría a quien ya respondió.
- El paso abre el modal en `questions` (`openOnboarding('questions')`), como "Unirte a grupos" hoy.

### R3-7b. El cuestionario del gran inversor (`specs/investor-quiz` QZ-14 a QZ-16, 2026-12-26)

- Con el flag `QUIZ_ENABLED` prendido, `loadOnboardingStep` (paso `questions`) y la página `/onboarding` traen `quiz: { total }` (`getQuizEntryOf`, de `GET /users/{id}/quiz`). La pista dice "Para saberlo, completa el cuestionario desde tu perfil, cuando quieras." en lugar de "Pronto podrás descubrir con quién", y suma la caja "Cuestionario completo · N preguntas · unos M minutos", un link a la página del cuestionario.
- En el modal, el link lo cierra **sin** terminar el onboarding (`close()` del modal, no el ×): "Completa tu perfil" lo vuelve a ofrecer.
- Con el flag apagado, o si el avance no carga, la pista queda como antes. El panel oscuro no cambia.

### R3-8. Datos y mocks

- **Contrato** (`src/lib/api/contract/`): `users.ts` suma `identity`, `savedDisplayName`, `signupProvider` y `onboardingAnsweredAt?` (P-074); `onboarding.ts`, las preguntas, las respuestas, el precargado, y los campos nuevos de las sugerencias (`reason`, `topics`, `topPost`, `identity`, `badges`, `resolvedTheses`, `activeCommunities`, `latestPost`), todos opcionales en el crudo para no romper con una respuesta vieja.
- **Mocks** (`src/mocks/onboarding.ts`): `signup-prefill` (el demo: Google, con nombre y sin foto), `onboarding/questions` (tres preguntas de ejemplo en los tres idiomas, la tercera con `showIf`), `onboarding-answers` (en memoria, `422` con `index`) y las sugerencias con sus campos nuevos. Todas `implemented: true` salvo P-074.
- **Snapshot E01:** documentar las rutas que hoy solo se nombran en su encabezado (precargado, preguntas y respuestas), con la forma del § 5 del backend.

### R3-9. Peso (OB3-21)

- Todo lo nuevo va en el chunk diferido del modal (el mismo `import()` de los formularios, OB-15 rev. 2), y el cropper, en su propio `import()` al elegir una imagen.
- `auth-gate-forms.tsx` (lo importa el layout) no suma imports. Margen de hoy: 0,9 KB en un grupo (204,1 de 205).

### R3-10. Decisiones

| #     | Decisión                                                                                   | Por qué                                                                                         |
| ----- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| D3-01 | La pista es un estado del paso de preguntas, no un paso aparte                             | La barra cuenta pasos de decisión; la pista solo se lee                                         |
| D3-02 | Tus intereses se calculan en el front durante el paso, con los `topics` de las sugerencias | Un `GET /users/{id}` por cada toque es lento, y el resultado es el mismo que calcula el backend |
| D3-03 | El panel oscuro usa `bg-foreground text-background`                                        | Sin tokens nuevos; en el tema oscuro se invierte solo                                           |
| D3-04 | "Responde 3 preguntas" espera a P-074                                                      | Sin saber si ya respondió, el paso molestaría a quien lo hizo                                   |
| D3-05 | La vista previa de "Completa tu perfil" es propia del feature                              | `profile-preview.tsx` es de `communities`, y los features no se importan entre sí               |
| D3-06 | El precargado reemplaza el nombre y la foto de Google que hoy salen de la sesión (AU-23)   | Una sola fuente para todas las redes; el backend ya copia el avatar                             |

### R3-11. Tests (OB3-22)

- **Unitarios:** `stepOrder`, `visibleQuestions`, `interestsOf`, `orderByIdentity`, `reasonFor`, `teasersOf` y los mappers; `ProfileForm` (identidad, vista previa, banner, privado), `QuestionsStep` (condicional, `422`, saltar), `HintCard`, `GroupList` y `PeopleList` (filas, secciones, por qué, acierto), `OnboardingAside` (los tres estados) y las actions (`getSignupPrefill`, `saveOnboardingAnswers`: input inválido, sin sesión, `userId` de la sesión).
- **e2e** (`e2e/onboarding.spec.ts`): el recorrido con tu nombre (personas antes que grupos) y con seudónimo, el salteado y "Responde 3 preguntas" desde el perfil, en mobile y desktop, con axe en claro y oscuro. `auth`, `signup-landing` y `profile-showcase` se ajustan a "Completa tu perfil".

### R3-12. Igual a la simulación (2026-12-25, pedido de Juan al probar)

Probado el modal, no se parecía a la simulación aprobada: faltaban la tipografía, el logo y la estructura. Se alinea con `Sim.dc.html` (medidas en línea del canvas):

- **"Completa tu perfil" entra al modal ancho** como paso 1 de 4: la barra arriba, su título y el panel oscuro con la vista previa. El modal de cuenta lo trata como un paso del onboarding (sin el título ni la línea del modal; el paso trae los suyos). En la página y en un celular, la vista previa va arriba del interruptor de privado.
- **El formulario, como la simulación:** la identidad en dos tarjetas (`IdentityChoice`: ícono, título y línea; un `RadioGroup`, el título nombra cada opción y la línea la describe); el banner de 80 px con "Agregar banner" encima y la foto de 72 px superpuesta con "Agregar foto" (`ImagePicker` con `compact`: solo sus botones; al encuadrar, solo el recorte); usuario (con "@" adentro del campo) y nombre en dos columnas, y con seudónimo el nombre dice "No se muestra"; el privado en una caja `bg-surface`; Continuar a la derecha.
- **La vista previa** (`ProfileSeen`, reemplaza a `ProfileCardPreview`): la tarjeta con foto, nombre o @usuario y Público/Privado, qué dice tu perfil a quien lo visita y qué ve de ti, con el resto bajo candado si es privado. Con el significado de hoy de privado (nadie más abre el perfil), no el "pide seguirlo" de la simulación.
- **El panel:** el logo `asinko.` arriba en todos los pasos (`OnboardingPanel`). Oscuro en los dos temas con la clase `dark` (sus tokens: `bg-background`, `bg-muted`, `text-muted-foreground`); la tarjeta de la vista previa va clara (`bg-foreground`), como se ve en el sitio. En las preguntas, cinco "?" negros sobre sepia con borde punteado, como el de "¿Tú?" (sin fotos ni nombres, decisión del PO del 2026-12-25; Juan, 2026-12-26: el "?" es la marca del onboarding en lugar de siluetas), el "?" punteado con "¿Tú?" y "Respondiste N de M" (las preguntas visibles); con la pista, el "?" grande y "Hay un parecido.".
- **Tipografía:** el título de cada paso, `type-step-title` (28 px, 700, −0,02 em; con `DialogTitle`, las clases sueltas de `STEP_TITLE`); la pista, 30 px con su rótulo en mayúsculas; las preguntas, 15 px en negrita, con sus opciones en dos columnas de píldoras de 40 px sin punto (`ChoiceGroup` con `size="grid"`).
- **Filas y pie:** filas de grupos y personas más compactas (avatar de 36 y 40 px, 8 px de relleno); en el modal, "Te uniste a N grupos" pasa al pie, a la izquierda del botón.
- **Alto fijo** (pedido de Juan al probar, 2026-12-25): desde `lg` el modal mide `min(40rem, 92dvh)`, como la simulación. Cada paso lo llena: el título arriba, la lista en el medio con su propio desplazamiento (`SCROLL`) y el botón fijo abajo. Las opciones de las preguntas son las píldoras blancas con línea `--faint` de la simulación, negras al elegirlas.
- **Esqueletos sin saltos** (pedido de Juan al probar, 2026-12-25): mientras baja el código del modal, `FormSkeleton` con `wide` dibuja el marco del paso (barra, título, campos) y el panel oscuro; mientras carga un paso, `StepSkeleton` toma su forma (las preguntas en píldoras de dos columnas, grupos y personas en filas) con el lugar del botón abajo. "Respondiste N de M" guarda su lugar hasta saber cuántas preguntas hay. Medido con Playwright: el botón queda en el mismo lugar con el esqueleto y con el paso cargado.
