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
