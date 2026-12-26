# Onboarding guiado — Requirements

> **Estado:** aprobado por el PO el 2026-12-13 ("si apruebo"), con Q1–Q8 como se recomiendan. MVP-152 ("[ID 33] Guided onboarding flow"): registro → intereses → comunidades → primer seguimiento. Hoy solo existe la bienvenida (username, nombre y foto; `specs/auth` AU-11).
>
> Lo pedido por el PO el 2026-12-13: (1) los intereses son una lista; si hace falta, se arma una propuesta para el backend; (2) solo para **cuentas nuevas**, **se puede saltear**, y si no se completó **aparece en el perfil**; (3) no hay diseño: se toman ideas de sitios que ya tienen onboarding.

## Objetivo

Que alguien que recién crea su cuenta no llegue a un feed "Siguiendo" vacío. En menos de un minuto elige qué temas le interesan, se une a algunos grupos y sigue a algunas personas que aciertan, y el feed ya tiene contenido. Quien no quiere hacerlo lo saltea, y lo retoma desde su perfil cuando quiera.

## Cómo lo hacen otros

| Sitio                   | Qué pide después del registro                                                                                           | Qué tomamos                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Reddit**              | "Intereses": temas como chips agrupados por categoría, con "Omitir". Después, comunidades sugeridas para unirse.        | Temas como **chips** y después **comunidades**, cada paso con su **Omitir**.                   |
| **X**                   | "¿Qué querés ver?": temas, con un mínimo de 3. Después, "No te pierdas nada": cuentas sugeridas, cada una con "Seguir". | **Personas sugeridas** con "Seguir" al lado, y un último paso que deja el feed con contenido.  |
| **Pinterest**           | Elegir 5 temas antes de seguir.                                                                                         | Nada: un mínimo alto frustra. Pedimos **uno**.                                                 |
| **Instagram / Threads** | Personas para seguir, con "Seguir a todos".                                                                             | Nada: seguir de a muchas sin mirarlas llena el feed de ruido.                                  |
| **LinkedIn**            | En el perfil propio, tarjetas "Sugerencias para ti" con lo que falta y una barra de avance. Solo las ves vos.           | Ya lo tenemos: "Completá tu perfil" (`specs/profile-showcase` PS-01). Ahí retoma quien salteó. |

## Lo que tiene el backend hoy (rama `dev`, leído del código el 2026-12-13)

El backend ya armó su parte de MVP-152 (22/10/2026), aunque nuestro snapshot del contrato no la documenta entera:

- **`GET /api/v1/interests`** (público): `{ items: [{ slug, name }] }`. En `dev` hay 13: Acciones, Commodities, Crypto, DeFi, ETFs, Forex, Índices, Inteligencia artificial, IPOs, Layer 1, Macro, Meme stocks y Value investing. Son las mismas etiquetas que usa Explore para saber qué grupos se parecen. Los nombres vienen **solo en español**.
- **`GET /api/v1/onboarding/suggestions?interests=crypto,macro&communities=12&users=8`** (con sesión): grupos con esos temas, los de esas clases de activo y el de tu país, de más miembros a menos, sin los que ya integrás. También personas que más publicaron ahí en 90 días, con su `accuracyRate`. Ya lo usa "Sugeridos" de la columna izquierda (P-052).
- **Marca de terminado:** el `User` trae `onboardingCompletedAt` (`null` = todavía no). `PATCH /users/{userId}` con `{ "onboardingCompleted": true }` lo marca. El backend lo pensó para "terminado **o** salteado": no distingue entre los dos.
- **Los intereses elegidos no se guardan:** solo sirven para pedir las sugerencias.
- Unirse a un grupo y seguir a una persona usan los endpoints de siempre.

## Preguntas

| #   | Pregunta                                                                                                                                         | Recomendación                                                                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿Qué pasos tiene?                                                                                                                                | **Tres: Intereses → Grupos → Personas**, como MVP-152. El username, el nombre y la foto ya los pide la bienvenida.                                                                                                                                                                                                                                                                                       |
| Q2  | ¿Dónde se muestra: en el modal de la bienvenida o en una página?                                                                                 | **En una página propia** (`/onboarding`, con el paso en la URL, así "Atrás" vuelve al paso anterior), a pantalla completa en mobile y centrada en desktop, como X. Tres pasos con listas largas no entran cómodos en el modal.                                                                                                                                                                           |
| Q3  | ¿Cuántos intereses hay que elegir?                                                                                                               | **Al menos uno para "Continuar"**, como Reddit. Sin elegir ninguno, "Omitir" lleva a los grupos más populares (el backend ya responde así sin `interests`).                                                                                                                                                                                                                                              |
| Q4  | Los nombres de los temas vienen solo en español. ¿Cómo se ven en inglés y portugués?                                                             | **Propuesta al backend (P-065):** que `GET /interests` mande el nombre en el idioma pedido (`?locale=en`). Mientras tanto, el front los traduce por `slug` en `messages/`, y uno que no conoce se muestra con el `name` del backend.                                                                                                                                                                     |
| Q5  | ¿Quién ve el onboarding? El backend lo muestra "mientras `onboardingCompletedAt` sea `null`", y eso incluye a todas las cuentas que ya existían. | **Solo quien acaba de terminar la bienvenida.** No se abre solo en ningún otro momento, así una cuenta vieja nunca lo ve sin pedirlo, sin migrar nada en el backend.                                                                                                                                                                                                                                     |
| Q6  | ¿Cómo sabe el perfil si quedó sin completar, si el backend no distingue "terminado" de "salteado"?                                               | **Por lo que la persona tiene, no por una marca:** "Completá tu perfil" suma dos pasos, **Unite a 3 grupos** y **Seguí a 1 persona**, con su avance real. Se tachan aunque los haga por otro lado, y cada uno abre el onboarding en su paso. No hace falta nada del backend. La alternativa es proponer una marca `onboardingSkippedAt`, pero esa marca miente si después se une a grupos por su cuenta. |
| Q7  | ¿A dónde lleva terminar (o saltear todo)?                                                                                                        | **Al mismo lugar que hoy la bienvenida** (`specs/signup-landing`): el perfil si el registro empezó desde la barra, o la página donde estaba si empezó por una acción (votar, comentar, unirse). El onboarding se mete en el medio y no cambia ese destino.                                                                                                                                               |
| Q8  | ¿Se guardan los intereses elegidos?                                                                                                              | **No en este spec:** el backend no tiene dónde, y lo que alimenta "Siguiendo" son los grupos y las personas. Si el PO quiere usarlos para Explore, va como otra propuesta.                                                                                                                                                                                                                               |

## Criterios de aceptación

Con las preguntas respondidas como se recomienda.

### Entrada

- [ ] **OB-01** Al terminar la bienvenida (AU-11) con una cuenta nueva, se abre el onboarding en el paso 1. Una cuenta que ya existía nunca lo ve sola (Q5).
- [ ] **OB-02** Arriba se ve en qué paso está ("Paso 1 de 3", con una barra) y una forma de **saltear todo**. "Atrás" (el del navegador y el de la página) vuelve al paso anterior sin perder lo elegido.
- [ ] **OB-03** Sin sesión, `/onboarding` lleva a entrar y después vuelve. Con sesión pero sin username, va antes a la bienvenida.

### Paso 1: Intereses

- [ ] **OB-04** Los temas de `GET /interests` como chips, en su idioma (Q4). Se eligen y se desmarcan con un toque o con el teclado, y el lector de pantalla dice si cada uno está elegido.
- [ ] **OB-05** "Continuar" se habilita con al menos un tema. "Omitir" sigue sin temas (Q3).

### Paso 2: Grupos

- [ ] **OB-06** Hasta 12 grupos sugeridos para esos temas, cada uno con su avatar, `#handle`, descripción (2 líneas), miembros y el botón **Unirse** de las tarjetas del Home. Ninguno viene marcado de antemano.
- [ ] **OB-07** Unirse y salir funcionan al instante y se anuncian, como en el resto del sitio. Arriba, "Te uniste a N".
- [ ] **OB-08** "Continuar" y "Omitir" llevan al paso 3. Sin sugerencias (o si falla el pedido), un estado vacío con "Continuar".

### Paso 3: Personas

- [ ] **OB-09** Hasta 8 personas sugeridas (de los grupos elegidos), cada una con foto, nombre, `@username`, titular y **% de acierto** cuando tiene, y un botón **Seguir**.
- [ ] **OB-10** "Terminar" y "Omitir" cierran el onboarding. Sin sugerencias, un estado vacío con "Terminar".

### Salida

- [ ] **OB-11** Al terminar o saltear todo, se marca el onboarding (`onboardingCompleted: true`) y se va al destino de siempre (Q7). Si la marca falla, se sigue igual: no traba a nadie.
- [ ] **OB-12** Lo que se hizo en el camino (unirse, seguir) queda hecho aunque después se saltee el resto.

### En el perfil

- [ ] **OB-13** "Completá tu perfil" suma **Unite a 3 grupos** (con "1 de 3") y **Seguí a 1 persona**, según lo que la persona tiene (Q6). Cada uno abre el onboarding en su paso, y al terminar vuelve al perfil.
- [ ] **OB-14** Como el resto de la tarjeta, solo lo ves vos, se puede ocultar y desaparece con todo completo.

### Calidad

- [ ] **OB-15** Mobile first (360 px), teclado, axe en claro y oscuro, los tres idiomas. La página del onboarding entra en el presupuesto de JS y no suma peso a las demás rutas.
- [ ] **OB-16** Tests unitarios de cada paso y de la salida; e2e del recorrido completo y del salteado, en mobile y desktop, con mocks.

## Fuera de alcance

- El onboarding en la app mobile (`asinko-mobile`).
- Guardar los intereses en el perfil o usarlos en Explore (Q8).
- Preguntas sobre la persona (experiencia invirtiendo, qué opera), como el "Sobre vos" de Reddit.
- Mostrarlo a cuentas viejas.

## Dependencias

- **Backend:** ya está todo lo necesario. Solo se propone **P-065**, los nombres de los temas por idioma, y no bloquea (Q4).
- **Snapshot del contrato:** sumar `GET /interests`, `onboardingCompletedAt` en el `User` y `onboardingCompleted` en `PATCH /users/{userId}` (E01).
- Cambia `specs/signup-landing` (la bienvenida pasa por el onboarding antes del destino) y `specs/profile-showcase` PS-02 (dos pasos más en la tarjeta).

## Revisión 2: el onboarding en el modal (2026-12-14)

> **Estado:** aprobado por el PO el 2026-12-14 ("si"). Pedido del PO al probarlo (2026-12-14): "en vez de página deberían ser modales, para seguir la lógica del login". Decisiones tomadas con él: modal con página de respaldo, cerrar equivale a saltear todo, y los pasos viajan en el chunk diferido que ya usa el modal.

Cambian estos criterios; el resto sigue igual.

- [ ] **OB-01 (rev. 2)** Si el username se eligió **en el modal**, el mismo modal sigue con el paso 1 del onboarding, sin cambiar de página. Si se eligió en la página `/welcome`, sigue en la página `/onboarding`, como hoy (así como el login tiene su modal y su página `/login`).
- [ ] **OB-02 (rev. 2)** En el modal, "Atrás" vuelve al paso anterior sin perder lo elegido. El "Atrás" del navegador no recorre los pasos del modal: es la misma página (igual que hoy los pasos del login).
- [ ] **OB-11 (rev. 2)** **Cerrar el modal** (la X, Esc o tocar afuera) equivale a "Saltear todo": marca el onboarding y lleva al destino de siempre.
- [ ] **OB-13 (rev. 2)** Los pasos "Unite a grupos" y "Seguí a alguien" de "Completá tu perfil" abren **el modal** en su paso, sobre el perfil. Al terminar o cerrarlo, se queda en el perfil y la tarjeta se actualiza.
- [ ] **OB-15 (rev. 2)** Los pasos del modal no suman una entrada nueva al manifiesto de chunks diferidos: van en el módulo que ya carga los formularios de la bienvenida. Si el perfil supera los 243 KB, se para y se consulta al PO.

### Fuera de alcance

- El paso del onboarding en la URL dentro del modal (se pierde con el modal: no se puede recargar en un paso ni compartirlo).
- Que el modal funcione sin JavaScript (la página `/onboarding` sí).

## Revisión 3: el onboarding nuevo (2026-12-25)

> **Estado:** aprobado (Juan, 2026-12-25: "dale, empezá con la T3-01"). El PO aprobó la simulación (artifact "Onboarding de Asinko — estado actual", página "Simulación", versión del 2026-12-22). Juan decidió el 2026-12-25 que esta entrega **no incluye el cuestionario de 50 preguntas**: va en una spec aparte cuando el PO y legal aprueben su contenido. Juan cerró R3-Q1 a R3-Q7 el mismo día: R3-Q1 y R3-Q4 distintas de la recomendación (el perfil privado se ofrece con lo que hace hoy, y el banner entra); el resto, como se recomienda.
>
> **Fuentes:** la simulación; `onboarding-necesidades.md` (fuera del repo, 2026-12-22) y su sección "Respuesta del backend (23/12)"; la respuesta del backend del 2026-12-23 § 5 ([`docs/references/api/responses/2026-12-23-backend.md`](../../docs/references/api/responses/2026-12-23-backend.md)); el snapshot E01, ya al día.

### Qué cambia

| Hoy (revisión 2)                            | Revisión 3                                                                                                                                              |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bienvenida: username, nombre, foto, 18 años | **Completa tu perfil:** lo mismo, más **cómo apareces** (con tu nombre o con un seudónimo), precargado según la red con la que entraste                 |
| Paso 1: elegir temas                        | **Tres preguntas** que dan una **pista**: "Tienes una semejanza con un gran inversor", sin decir con quién                                              |
| Paso 2: grupos de esos temas                | **Grupos:** "Para ti" (por tus respuestas) y "Más grupos". Tocar la fila te une. Cada grupo suma sus temas a **tus intereses**: ya no hay paso de temas |
| Paso 3: personas                            | **Personas**, con el acierto en contexto y por qué se sugieren. **Con tu nombre, este paso va antes que los grupos**                                    |
| Modal blanco                                | El modal del onboarding suma el **panel oscuro** a la derecha en desktop: tus intereses y un adelanto de tu feed                                        |

### Lo que tiene el backend (`dev`, 2026-12-23)

Todo lo que usa esta revisión ya está en `dev` y en el snapshot E01:

- `GET /users/{userId}/signup-prefill`: `provider`, `name`, `avatarUrl`, `usernameSuggestion`, `identitySuggestion` y `isPublicSuggestion`.
- `identity: REAL | ALIAS` en `POST /users` (sin ella, `REAL`) y en `PATCH /users/{userId}`. Con `ALIAS`, `displayName` viaja `null` en toda la API; el dueño recibe `savedDisplayName`.
- `GET /onboarding/questions?locale=` (público), con `showIf` para la pregunta que depende de otra, y `PUT /users/{userId}/onboarding-answers` → `{ suggestedTopics }`, `422 INVALID_ANSWER` con `index`.
- `GET /onboarding/suggestions`: sin `interests`, usa las respuestas guardadas; cada grupo trae `reason: "MATCH" | null`, `topics` y `topPost` (con `author`, `type` y `meta`); cada persona, `identity`, `badges`, `resolvedTheses`, `activeCommunities` y `latestPost`.
- `interests` en `GET /users/{userId}`, solo para el dueño: los temas de sus grupos.
- **No están:** los logins con Apple y LinkedIn (configuración de Supabase, MVP-127 y uno a crear). Reddit queda afuera. El precargado funciona igual con Google y email, y con los otros apenas se activen.

### Preguntas

| #     | Pregunta                                                                                                                                                                                  | Recomendación                                                                                                                                                                                                                                                                                                          |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R3-Q1 | **Perfil privado.** La simulación dice "Solo las personas que apruebes ven tus posts", pero en el backend privado sigue siendo `404` en todo el perfil, y es una pregunta abierta del PO. | Se recomendaba sacarlo. **Decidido (Juan, 2026-12-25): se ofrece con lo que hace hoy**, con un texto que no promete otra cosa: "Nadie más puede abrir tu perfil". Marcado según `isPublicSuggestion` (Apple lo sugiere). Como hoy "Editar perfil" no tiene cómo cambiarlo, el mismo interruptor se suma ahí (OB3-04b). |
| R3-Q2 | **La pista sin el cuestionario.** La pantalla "Tu pista" invita a completar el cuestionario desde el perfil, que esta entrega no trae.                                                    | Mostrar la pista (silueta con "?" y "Tienes una semejanza con un gran inversor") **sin la caja del cuestionario**, con "Pronto podrás descubrir con quién". El perfil no suma nada hasta la spec del cuestionario.                                                                                                     |
| R3-Q3 | **El logro "Primeros pasos"** que la simulación desbloquea al terminar las preguntas. Los logros son de la fase 3 del backend (P-030); en el front se ven solo con mocks.                 | **Fuera** hasta P-030.                                                                                                                                                                                                                                                                                                 |
| R3-Q4 | **El banner** en "Completa tu perfil". La simulación pide foto y banner.                                                                                                                  | Se recomendaba solo la foto. **Decidido (Juan, 2026-12-25): foto y banner**, como en la simulación. El banner usa el recorte de 5:1 de "Editar perfil" (`react-easy-crop`), que se carga recién al elegir una imagen, para no sumar peso al modal (OB3-21).                                                            |
| R3-Q5 | **Las tres preguntas definitivas.** En `dev` hay tres de ejemplo, marcadas `[ejemplo]`. El front muestra lo que manda el backend.                                                         | El front no las escribe: las lee de `GET /onboarding/questions`. **No sale a producción** hasta que el PO cargue las definitivas en los tres idiomas. Se anota en Dependencias.                                                                                                                                        |
| R3-Q6 | **Cuentas que ya existen.** El onboarding sigue siendo solo para cuentas nuevas. ¿Quien ya tiene cuenta puede responder las preguntas?                                                    | Sí: "Completa tu perfil" suma **"Responde 3 preguntas"**, que abre el modal en las preguntas (como hoy "Unirte a grupos"). Desaparece cuando el backend tiene respuestas guardadas.                                                                                                                                    |
| R3-Q7 | **El panel oscuro en mobile.**                                                                                                                                                            | **Solo desde `lg`**, como el panel de las ventanas de edición. En mobile, el paso muestra la lista sola; tus intereses se ven como una línea arriba de la lista.                                                                                                                                                       |

### Criterios de aceptación

Los de la revisión 2 siguen valiendo salvo lo que cambia acá (el modal, cerrar = saltear todo, la página `/onboarding` de respaldo, "Completa tu perfil").

**Completa tu perfil** (reemplaza la bienvenida de AU-11)

- [ ] **OB3-01** Al abrirse, pide el precargado (`signup-prefill`) y deja puestos el usuario sugerido, el nombre y la foto que traiga. Con email, nada precargado. Si el pedido falla, el formulario sigue vacío, sin error.
- [ ] **OB3-02** **Cómo apareces:** dos opciones, "Con tu nombre" y "Con un seudónimo", marcada la que sugiere la red (`identitySuggestion`; con email, "Con un seudónimo"). Con tu nombre, el campo Nombre es obligatorio; con seudónimo, el nombre se oculta y una línea dice "Solo tu @usuario". Lo escrito en Nombre no se pierde al cambiar de opción.
- [ ] **OB3-03** Una vista previa chica muestra cómo te ven los demás (foto, nombre o solo @usuario) y se actualiza mientras escribes.
- [ ] **OB3-04** "Continuar" crea el perfil con `identity` y, con tu nombre, `displayName`. Siguen el username sugerido, sus errores, la foto opcional y el checkbox de 18 años (AU-11).
- [ ] **OB3-04a** **Banner opcional** (R3-Q4), con el mismo recorte de 5:1 y el mismo tamaño de subida que "Editar perfil" (`specs/edit-group-preview`). La vista previa de OB3-03 lo muestra.
- [ ] **OB3-04b** **Perfil privado** (R3-Q1): un interruptor "Perfil privado", con "Nadie más puede abrir tu perfil" debajo, marcado según `isPublicSuggestion` (sin sugerencia, apagado). Se manda como `isPublic` al crear el perfil. "Editar perfil" suma el mismo interruptor (`PATCH /users/{userId}` `{ isPublic }`), para poder cambiarlo después.

**Las tres preguntas**

- [ ] **OB3-05** Las preguntas de `GET /onboarding/questions` en el idioma de la página, una debajo de otra, cada una con sus opciones como una lista de radio (un toque elige). Una pregunta con `showIf` aparece solo cuando su condición se cumple, y si deja de cumplirse se borra su respuesta.
- [ ] **OB3-06** "Ver mi pista" se habilita con todas las preguntas visibles respondidas y manda `PUT /onboarding-answers`. Un `422 INVALID_ANSWER` marca la pregunta de su `index`; otro error se dice arriba y lo elegido se conserva.
- [ ] **OB3-07** **La pista:** silueta con "?", "Tienes una semejanza con un gran inversor" y "Pronto podrás descubrir con quién" (R3-Q2). Nunca un nombre, una cara ni un porcentaje. El aviso "Es un juego: no es un perfil de riesgo ni una recomendación de inversión" va en las preguntas y en la pista. "Continuar" sigue al paso siguiente.
- [ ] **OB3-07b** **Rehacer** (Juan, 2026-12-26, como la simulación): en la pista, "Rehacer" vuelve a las preguntas con las respuestas elegidas; "Ver mi pista" las guarda otra vez (`PUT` las reemplaza).
- [ ] **OB3-08** Se puede saltar: "Saltar" sigue sin guardar respuestas, y los grupos se sugieren por popularidad.

**Orden de los pasos**

- [ ] **OB3-09** Con `identity: REAL`, personas va antes que grupos; con `ALIAS`, grupos primero. La barra dice el paso y el total ("Paso 3 de 4").

**Grupos**

- [ ] **OB3-10** Dos secciones: **"Para ti"** (`reason: "MATCH"`, con "Por tu respuesta") y **"Más grupos"**. Sin grupos "Para ti", solo "Más grupos" sin título.
- [ ] **OB3-11** Cada fila (avatar, `#handle`, descripción en dos líneas, miembros y sus temas) es un botón que **une y deja** el grupo, con estado anunciado (`aria-pressed` y el texto "Unido"). Unirse y salir son al instante, como en el resto del sitio.
- [ ] **OB3-12** **Tus intereses:** los temas de los grupos a los que te uniste en el paso, sin repetir, se ven en el panel (R3-Q7). Salir de un grupo saca sus temas, salvo que otro grupo elegido los tenga.
- [ ] **OB3-13** "Saltar por ahora" mientras no te uniste a ninguno; "Continuar" después.

**Personas**

- [ ] **OB3-14** Ordenadas según tu identidad: con tu nombre, primero quienes publican con su nombre; con seudónimo, primero los seudónimos.
- [ ] **OB3-15** Cada fila sigue y deja de seguir entera, como los grupos, y muestra: foto, nombre (o solo @usuario con `ALIAS`), la insignia "Verificado con LinkedIn" si tiene `LINKEDIN_VERIFIED`, **"79 % de acierto · 212 tesis"** (con menos de 5 resueltas, "Nuevo · 3 tesis resueltas") y **por qué se sugiere**: "Publica en #macro, como tú" con un grupo elegido en común, o sus dos grupos principales si no hay ninguno.
- [ ] **OB3-16** "Saltar por ahora" mientras no sigues a nadie; "Terminar" (o "Continuar", si quedan grupos) después.

**El panel oscuro** (desktop, desde `lg`)

- [ ] **OB3-17** A la derecha del modal, oscuro, como en la simulación. En las preguntas: "Tres preguntas, una pista". En grupos y personas: **tus intereses** y **"Tu feed, un adelanto"**: el último post de hasta 3 grupos a los que te uniste (`topPost`), o de hasta 3 personas que seguiste (`latestPost`), del más reciente al más viejo, con su tipo y su dato corto (votos y comentarios, convicción y plazo, o votos de la encuesta). En grupos, también "Tus grupos suman N personas".
- [ ] **OB3-18** Sin grupos ni personas todavía, tres tarjetas de esqueleto con "Únete a un grupo y aquí verás lo que se publica" (o "Sigue a alguien…").

**En el perfil y en la salida**

- [ ] **OB3-19** "Completa tu perfil" suma **"Responde 3 preguntas"** para quien no tiene respuestas guardadas; abre el modal en las preguntas (R3-Q6). El backend todavía no dice si alguien ya respondió: se propone `onboardingAnsweredAt` (P-074, design R3-7), y hasta entonces el paso no se muestra contra el backend real. Lo demás de la salida no cambia (OB-11, OB-12).

**Calidad**

- [ ] **OB3-20** Mobile first (360 px), teclado (las listas de radio con flechas, las filas con Enter y Espacio), axe en claro y oscuro (el panel oscuro también), los tres idiomas.
- [ ] **OB3-21** El modal sigue cargando sus pasos en el mismo `import()` (OB-15 rev. 2): ninguna ruta pasa los 205 KB.
- [ ] **OB3-22** Tests unitarios de cada paso, del orden y del panel; e2e del recorrido completo con tu nombre y con seudónimo, y del salteado, en mobile y desktop, con mocks.

### Fuera de alcance

- El **cuestionario de 50 preguntas**, el ranking de parecidos, la tarjeta del perfil "A quién te pareces" y compartir el resultado (spec aparte).
- Los botones de **Apple y LinkedIn** en el registro: se suman cuando el backend los active en Supabase (MVP-127 y el ticket de LinkedIn). Reddit queda afuera (backend, 2026-12-23).
- Que privado signifique "el historial se ve y los posts no" (la propuesta de la simulación): es la pregunta abierta 1 del PO, y en el backend privado sigue siendo `404` en todo el perfil.
- El logro "Primeros pasos" (R3-Q3).
- Mostrar la identidad (`ALIAS`) en el resto del sitio: el backend ya manda `displayName: null`, y el front ya cae al @usuario. Si algo se rompe con `null`, se arregla como bug.

### Dependencias

- **PO:** las tres preguntas definitivas en es, en y pt (R3-Q5). Bloquean producción, no el desarrollo.
- **Backend:** solo **P-074**, saber si alguien ya respondió las preguntas (para OB3-19; no bloquea lo demás). Los logins con Apple y LinkedIn, cuando se activen, usan esta misma pantalla sin cambios.
- **Mocks:** las rutas nuevas están implementadas en `dev`; con `API_MOCKS=true` hacen falta sus mocks (`signup-prefill`, `onboarding/questions`, `onboarding-answers` y las sugerencias con sus campos nuevos).
- Cambian `specs/auth` AU-11 (la bienvenida pasa a "Completa tu perfil") y `specs/profile-showcase` (un paso más en la tarjeta).
