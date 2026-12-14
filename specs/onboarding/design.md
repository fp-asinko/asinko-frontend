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
