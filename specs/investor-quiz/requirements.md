# El cuestionario del gran inversor — Requirements

> **Estado:** aprobado (Juan, 2026-12-26: "si ambas cosas"). Juan cerró Q4 a Q11 como se recomienda, el mismo día del borrador.
> **Ticket:** MVP-631 ("Cuestionario del gran inversor (estructura)"). MVP-152, el onboarding, lo dejó afuera (`specs/onboarding` R3-Q2).
> **Fuente:**
>
> - La respuesta del backend del 2026-12-23 (`docs/references/api/responses/2026-12-23-backend.md § 5.6`): **el motor y las rutas están listos** (`GET /api/v1/quiz`, `GET`, `PUT` y `DELETE /api/v1/users/{userId}/quiz`). El contenido de `dev` es de ejemplo: 12 preguntas en 4 dimensiones y 4 inversores inventados, sin fotos.
> - La simulación aprobada por el PO (artifact "Onboarding de Asinko — estado actual", página "Simulación"): el cuestionario a pantalla completa, "Pregunta N de 50", el adelanto "Te pareces en un N % a este inversor", "Seguir después", el ranking de parecidos, "Rehacer el cuestionario" y "Ver mi perfil".
> - La pista del onboarding (`specs/onboarding` OB3-07): hoy dice "Pronto podrás descubrir con quién" porque el cuestionario no existía.
>
> **Decisiones de Juan (2026-12-26):**
>
> - **Q1:** se construye **la estructura completa contra el contenido de ejemplo de `dev`**, y queda **oculta en producción** con un flag de entorno hasta que el PO y legal aprueben las 50 preguntas, los perfiles y las fotos. El contenido lo pone el backend: el front no tiene preguntas ni inversores propios.
> - **Q2:** el cuestionario vive en **su propia página**, a pantalla completa como en la simulación, y se puede retomar.
> - **Q3:** las **fotos son las que mande el backend**: borrosa en el adelanto, nítida en el resultado, con su licencia. Si viene `null`, el "?" sepia del onboarding (`MYSTERY_MARK`). La decisión legal queda en el contenido del backend.

## User stories

- Como inversor nuevo, quiero saber a qué gran inversor me parezco, para entender mi forma de invertir con algo que me resulte familiar.
- Como persona con poco tiempo, quiero dejar el cuestionario a la mitad y retomarlo donde lo dejé, para no perder lo que ya respondí.
- Como alguien que cambió de forma de invertir, quiero rehacer el cuestionario, para que el resultado diga lo que hago hoy.

## Preguntas

Cerradas por Juan el 2026-12-26: todas como se recomienda.

| #   | Pregunta                                                                                                           | Recomendación                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q4  | **La URL.** `i18n.md` traduce las rutas; `/onboarding` quedó igual en los tres idiomas.                            | **Traducida:** `/en/quiz`, `/es/cuestionario`, `/pt/questionario`, como `settings` / `ajustes` / `configuracoes`.                                                                                                                                     |
| Q5  | **El flag.** Cómo se oculta en producción y cómo se prende cuando esté el contenido.                               | Una variable de servidor (`QUIZ_ENABLED`, validada en `src/env.ts`), apagada por defecto en producción y prendida en desarrollo y preview. Apagado: la página da 404 y no hay entradas. Prenderlo es cambiar la variable, sin deploy de código.       |
| Q6  | **Una pregunta por pantalla.** La simulación muestra una por vez.                                                  | Una por pantalla. Elegir una opción la guarda y pasa a la siguiente sola, después de un instante para ver lo elegido. "Atrás" vuelve a la anterior con su respuesta marcada.                                                                          |
| Q7  | **Cuándo se guarda.** El `PUT` del backend agrega o cambia respuestas sin borrar las demás.                        | **Cada respuesta**, al elegirla: así "Seguir después" no pierde nada y se retoma desde otro dispositivo. Si falla, la pregunta se queda en pantalla con el error y lo elegido.                                                                        |
| Q8  | **El adelanto.** El backend lo manda desde la 5.ª respuesta (`preview`: porcentaje, nivel de borroso y foto).      | Una tarjeta arriba de la pregunta, desde la 5.ª respuesta, que se actualiza con cada una: "Te pareces en un N % a este inversor", con la foto borrosa o el "?". Nunca el nombre hasta el resultado.                                                   |
| Q9  | **El resultado.** El backend manda el inversor, el porcentaje, tus dimensiones y las suyas, y los 5 más parecidos. | Como la simulación: el inversor con su foto (o el "?"), su descripción y el porcentaje; tus dimensiones al lado de las suyas; "Tu ranking de parecidos" con los 5; "Rehacer el cuestionario" (con confirmación, `DELETE`) y "Ver mi perfil".          |
| Q10 | **Las entradas.** Hoy no hay ninguna.                                                                              | Con el flag prendido: la caja "Cuestionario completo · 50 preguntas" en la pista del onboarding (la que R3-Q2 dejó afuera) y un paso en "Completa tu perfil" del propio perfil, mientras no esté terminado. Con el flag apagado, todo sigue como hoy. |
| Q11 | **Sin sesión.** `GET /quiz` es público, pero las respuestas son de una cuenta.                                     | Pide entrar: la página abre el modal de cuenta y vuelve al cuestionario al entrar (`?next=`, como el resto del sitio).                                                                                                                                |

## Criterios de aceptación

### La página

- [x] **QZ-01** Con el flag prendido, la página del cuestionario existe en los tres idiomas (Q4). Con el flag apagado, da 404 y ninguna parte del sitio la enlaza (Q1, Q5).
- [x] **QZ-02** Sin sesión, pide entrar y vuelve al cuestionario (Q11).
- [x] **QZ-03** La primera vez muestra una portada: qué es, cuánto lleva ("N preguntas · unos 10 minutos", con el total del backend) y el aviso "Es un juego: no es un perfil de riesgo ni una recomendación de inversión". "Empezar" va a la primera pregunta. Debajo, "Lo que vas a descubrir": cada dimensión con sus dos extremos, como las manda el backend (Juan, 2026-12-27).
- [x] **QZ-04** Con respuestas guardadas y sin terminar, retoma en la primera pregunta sin responder (Q2). Con el cuestionario terminado, muestra el resultado.

### Las preguntas

- [x] **QZ-05** Una pregunta por pantalla (Q6), con "Pregunta N de M" (el total del backend, 12 en `dev` y 50 con el contenido final) y la barra partida en secciones como la simulación: un segmento por dimensión, con su nombre y la actual destacada (Juan, 2026-12-26: la spec había dejado una sola barra).
- [x] **QZ-06** Elegir una opción la guarda (`PUT`, Q7) y pasa a la siguiente. Un `422 INVALID_ANSWER` o un error de red deja la pregunta en pantalla con el error y lo elegido.
- [x] **QZ-07** "Anterior" vuelve a la pregunta anterior con su respuesta marcada; cambiarla guarda la nueva.
- [x] **QZ-08** "← Tu perfil", arriba, sale del cuestionario sin perder nada y vuelve al perfil; a su lado, "N preguntas · unos M minutos" hasta la primera respuesta y "Guardado · N de M" después (como la simulación).
- [x] **QZ-09** Desde la 5.ª respuesta, la tarjeta del adelanto (Q8): el porcentaje y la foto con el nivel de borroso del backend, o el "?" sepia si no hay foto (Q3). Nunca el nombre.
- [x] **QZ-10** El aviso de juego está en todas las pantallas del cuestionario.

### El resultado

- [x] **QZ-11** Al responder la última, el resultado (Q9): el inversor (nombre, descripción, foto nítida con su licencia, o el "?"), el porcentaje, tus dimensiones al lado de las suyas y "Tu ranking de parecidos" con los 5: desde `lg`, en la columna derecha, con "Quién ya lo hizo" debajo y sin el banner; debajo, en la página (Juan, 2026-12-27).
- [x] **QZ-12** "Rehacer el cuestionario" pide confirmación, borra las respuestas (`DELETE`) y vuelve a la primera pregunta.
- [x] **QZ-13** "Ver mi perfil" lleva al propio perfil.

### Las entradas

- [x] **QZ-14** Con el flag prendido, la pista del onboarding suma la caja "Cuestionario completo" con el total de preguntas, que lleva a la página, y dice "Para saberlo, completa el cuestionario desde tu perfil" en lugar de "Pronto podrás descubrir con quién" (Q10).
- [x] **QZ-15** Con el flag prendido, "Completa tu perfil" suma el paso del cuestionario mientras no esté terminado (Q10).
- [x] **QZ-16** Con el flag apagado, la pista y "Completa tu perfil" quedan como hoy.

### Calidad

- [x] **QZ-17** Mobile first: funciona a 360 px, con teclado y lector de pantalla; las opciones son un grupo de radio con la pregunta como rótulo; el foco va a la pregunta nueva al avanzar.
- [x] **QZ-18** El movimiento de la simulación (la pregunta que entra, la barra, el adelanto que se aclara), con los tokens de `design-system.md` y la regla de movimiento reducido.
- [x] **QZ-19** Textos en en, es y pt. El contenido (preguntas, opciones, inversores) llega del backend en el idioma de la página (`?locale=`).
- [x] **QZ-20** El presupuesto de JS (`seo.md`): la página nueva entra en la medición, y las entradas no suman peso a las demás rutas más allá de lo medido.
- [x] **QZ-22** La columna derecha de la portada, desde `lg`: el banner de Season Tokens (el del Home), "¿Cuál de ellos eres?" con un "?" por inversor del contenido (nunca un nombre) y cuántas personas ya lo hicieron con los inversores que más salen (P-075). Si un dato falla, su tarjeta no aparece. Sin scroll en una pantalla de 900 px de alto (Juan, 2026-12-27).
- [x] **QZ-23** En las preguntas, debajo del panel de la columna derecha (desde `lg`): "Cómo responder" (no hay respuestas correctas, ir con lo primero que pienses y cuánto lleva, que cada respuesta se guarda). Sin el banner de Season Tokens, que daba scroll. Sin scroll en una pantalla de 900 px de alto (Juan, 2026-12-27).
- [x] **QZ-21** Tests unitarios de cada componente, hook, esquema y action; e2e del recorrido (empezar, seguir después, retomar, terminar, rehacer) contra el contenido de ejemplo de los mocks, con axe.

## Fuera de alcance

- **El contenido:** las 50 preguntas, los perfiles y las fotos de los inversores reales. Lo deciden el PO y legal, y lo carga el backend.
- **El resultado en el perfil de otra persona** (`GET /users/{id}/quiz-result`): espera la decisión del PO (pregunta 3 de la respuesta del backend).
- **Compartir el resultado:** depende de la misma decisión.
- **El logro "Primeros pasos"** y cualquier logro del cuestionario (P-030).
- **El recordatorio por mail** (`QUIZ_REMINDER`): va después de los mails.

## Dependencias

- Las rutas del cuestionario en `dev` (listas según el backend). El snapshot del contrato (`docs/references/api/E01-identidad-y-cuenta.md`) las nombra pero no las documenta: se copian de la respuesta del 2026-12-23 en el diseño.
- `specs/onboarding`: la pista y "Completa tu perfil" (QZ-14, QZ-15).
- Para salir al público: el contenido aprobado por el PO y legal, y prender el flag.
