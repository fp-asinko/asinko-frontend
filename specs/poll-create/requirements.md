# Crear encuestas — Requirements

> **Estado:** borrador, 2026-12-15. Juan cerró Q4, Q7 y Q8 el mismo día. Q5 y Q6 se respondieron el 2026-12-16 con el código del backend (`asinko-app` dev). Falta la aprobación del PO y del lead técnico. **Revisión del 2026-12-17 (Q9):** la descripción pasa de cada opción a la encuesta.
> **Ticket:** MVP-135 ("[ID 16] Polls UI (create + vote)"). Votar ya funciona en el feed (`specs/home` H-15, `specs/poll-pie`). Lo que falta es **crearlas**.
> **Fuente:**
>
> - El contrato `POST /api/v1/polls` (`docs/references/api/E03-posts-contenido-abierto.md § Recurso Poll`), que según el ticket el backend ya implementó.
> - El formulario de encuesta del prototipo (`docs/references/prototype.html`, formato `encuesta`): la pregunta, las opciones con "+ Add option" y "×", y la duración.
>
> **Decisiones de Juan (2026-12-15):**
>
> - **Q1:** de 2 a 6 opciones, como acepta el backend (el prototipo llegaba a 4).
> - **Q2:** cinco plazos (1, 3, 7, 14 y 30 días), 7 por defecto. Toda encuesta cierra: no se ofrece "Sin cierre".
> - **Q3:** los resultados se ven **al votar** (`resultsVisibility: ON_VOTE`) y el voto **no se puede cambiar** (`allowVoteChange: false`). Son fijos y el formulario no los muestra.
> - ~~**Q3b:** cada opción puede llevar una descripción corta, opcional.~~ Reemplazada por Q9 (2026-12-17).
> - **Q4:** en mobile, la fila de formatos hace scroll horizontal, como Reddit.
> - **Q7:** la encuesta tiene **su propia página**, `/{locale}/poll/{id}`, como una tesis.
> - **Q8:** la caja de publicar del Home suma el ícono de encuesta, después de Tesis.
>
> **Decisión de Juan (2026-12-17), al probar contra dev:**
>
> - **Q9:** las opciones **no llevan descripción**: no hace falta para elegir entre opciones cortas. En su lugar, la **encuesta** suma una descripción opcional debajo de la pregunta, para dar contexto. Como el backend no la tiene, se propone (P-067 en `proposals.md`):
>   1. Markdown con menciones `$ # @`, igual que el cuerpo de un post, y se muestra con el mismo componente.
>   2. Hasta 2000 caracteres.
>   3. No se edita después de publicar, igual que la pregunta y las opciones.
>   4. En el feed, la tarjeta muestra el comienzo; en `/poll/{id}`, el texto completo.

## User stories

- Como inversor, quiero preguntarle algo a un grupo con opciones cerradas, para conocer qué piensa la comunidad sin leer cien comentarios.
- Como miembro de un grupo, quiero ver en el feed las encuestas nuevas con el contexto de la pregunta, para votar sabiendo qué elijo.

## Criterios de aceptación

### El formato

- [x] **PL-01** La página de crear post suma el formato **Encuesta** (ícono `ChartBarIcon`, el mismo de la marca POLL de la tarjeta) entre Imagen y Tesis.
- [x] **PL-01b** En mobile, la fila de formatos hace scroll horizontal, como las pestañas de Reddit (Q4). Un degradé en el borde avisa que hay más, y el formato elegido queda a la vista al llegar. Desde `sm` entran todos, con sus íconos. Ningún formato queda tapado en en, es ni pt.
- [x] **PL-02** Se elige la comunidad con el mismo selector que los demás formatos. La encuesta se publica en un grupo o en el canal personal, según lo que acepte el backend (Q5).

### El formulario

- [x] **PL-03** **Pregunta:** obligatoria, de 300 caracteres como máximo (el límite del backend). Muestra los caracteres que quedan al acercarse al límite, como el título de un post.
- [x] **PL-04** **Opciones:**
  - Arranca con dos opciones vacías y se suman hasta seis con "+ Agregar opción".
  - Cada opción se quita con su "×" mientras haya más de dos.
  - Cada opción es obligatoria y no puede repetir el texto de otra (sin distinguir mayúsculas ni espacios de los bordes).
  - El largo máximo de una opción sale del backend (Q6).
- [x] **PL-05** **Descripción de la encuesta** (Q9): opcional, en la caja del cuerpo de un post, debajo de la pregunta. Markdown, con la misma barra de formato y las sugerencias de `$ # @` que el cuerpo de un post. Hasta 2000 caracteres, con el contador desde el 80 %. Una descripción vacía o de solo espacios no se manda. Las opciones no llevan descripción.
  - _En espera de P-067 (PO, 2026-12-25):_ el backend de `dev` todavía no guarda la descripción y lo escrito se perdería. El formulario no la ofrece (`POLL_DESCRIPTION_ENABLED = false`) hasta que el backend la implemente; la tarjeta y la página la muestran si una encuesta la trae. Está hecha y testeada con el campo encendido (`withDescription`).
- [x] **PL-06** **Duración:** un selector con 1, 3, 7, 14 y 30 días, 7 por defecto. Al publicar, el servidor calcula `closesAt` desde ese momento. El formulario no manda una fecha armada en el navegador.
- [x] **PL-07** Debajo de la duración, una línea fija avisa que "Los resultados se ven al votar. El voto no se puede cambiar." Quien crea la encuesta sabe así cómo va a funcionar.

### Publicar

- [x] **PL-08** Publicar manda `question`, `description?` (P-067), `options` (`{ label }` en el orden en que están), `closesAt`, `resultsVisibility: ON_VOTE` y `allowVoteChange: false`. El `userId` sale de la sesión, en una Server Action que valida todo con zod.
- [x] **PL-09** Mientras se publica, el botón queda deshabilitado (sin doble envío). Un error del backend (`422`, `403`, `429`, caída) se muestra con un mensaje claro y lo escrito se conserva.
- [x] **PL-10** Sin sesión, publicar abre el modal de cuenta, como en los demás formatos.
- [x] **PL-11** Al publicar, se llega a la página de la encuesta nueva (PL-17).
- [x] **PL-12** Salir con algo escrito pide confirmar, como en los demás formatos. Las encuestas no se guardan como borrador porque el backend no tiene borradores de encuestas: el botón Borradores no aparece en este formato.

### Verla

- [x] **PL-13** En la tarjeta de encuesta del feed, la descripción de la encuesta aparece debajo de la pregunta, como el cuerpo de un post: Markdown con sus menciones, hasta 6 líneas y "Ver más" si sigue (Q9). Una encuesta sin descripción se ve igual que hoy. La descripción de una opción, si el backend la manda, no se muestra.
- [x] **PL-14** Una encuesta recién creada aparece primero en "Nuevos" de su grupo, con 0 votos y "Cierra en 7 días" (o el plazo elegido).

- [x] **PL-14b** El ícono de encuesta de la caja de publicar del Home lleva a crear post con el formato Encuesta elegido (Q8). Va después de Tesis, con su globo de ayuda (`HoverHint`), y la fila sigue entrando a 360 px.

### La página de la encuesta (Q7)

- [x] **PL-17** Cada encuesta tiene su página, `/{locale}/poll/{id}`, igual en todos los idiomas, como `/post` y `/thesis`. Usa `GET /api/v1/polls/{id}`. Arriba va el botón Volver del detalle de post. Después, la tarjeta completa: la cabecera del grupo, la pregunta como `<h1>`, la descripción completa, las opciones, el voto con sus resultados según `resultsVisibility` y cuándo cierra. Al final, los comentarios con su caja para comentar, como en un post (`/polls/{id}/comments`, que ya existe).
- [x] **PL-18** En el feed, toda la tarjeta de encuesta lleva a su página (`CardLink`), como un post o una tesis. Votar, el grupo, el autor y Unirse siguen siendo sus propios controles. "Ver todos los comentarios" también lleva a la página.
- [x] **PL-19** Una encuesta que no existe da 404 (`notFound()`). Si el backend falla, se muestra la página de error con reintentar. Como `/post`, la página va fuera de `(main)` y sin `loading.tsx`, para que el 404 sea real.
- [x] **PL-20** **SEO:** el título es la pregunta; la descripción, la de la encuesta en texto plano si tiene, y si no las opciones ("Sí · No · Depende"); canonical y `hreflang` por idioma. La imagen para compartir es la de un post (`specs/share-preview`), con la pregunta.
- [x] **PL-21** Compartir la encuesta usa el menú de compartir de los posts, con el link a su página.

### Calidad

- [x] **PL-15** Textos en en, es y pt. A 360 px sin scroll horizontal y con todo usable con teclado: agregar y quitar opciones mueve el foco a un lugar lógico. Axe sin violaciones en claro y oscuro. El presupuesto de JS (244 KB desde esta spec) se respeta: el formulario va en el chunk diferido del editor, como los demás.
- [x] **PL-16** El mock de `POST /api/v1/polls` crea la encuesta con la forma del contrato y simula `422`. Con `API_MOCKS=true`, la encuesta nueva aparece en el feed y su página abre con `GET /polls/{id}`.
- [x] **PL-22** La página de la encuesta entra en `e2e/performance.spec.ts` y respeta el presupuesto de JS (244 KB desde esta spec; ver `seo.md` § Historial). Se dibuja en el servidor: solo votar, comentar y compartir son cliente.

## Preguntas abiertas

- **Q5. ¿Encuesta en el canal personal?** El contrato pide `communityId`. **Respondida (2026-12-16, código de `asinko-app` dev):** sí, con las mismas reglas que un post (`requirePublishTarget`): solo el canal propio; otro, `403 PERSONAL_CHANNEL_OWNER_ONLY`.
- **Q6. Largos de opción y descripción.** El contrato no los dice. Proponíamos 80 y 140. **Respondida (2026-12-16, código de `asinko-app` dev):** el backend corta en 120 para la opción y 300 para la descripción (el largo de sus columnas), con `422 VALIDATION_ERROR`. Usamos 120 para la opción; la descripción de una opción ya no se usa (Q9). Falta sumarlo al contrato (P-066).

## Fuera de alcance

- Editar o borrar una encuesta.
- El menú "⋯" de la página (destacar, reportar): igual que hoy en la tarjeta.
- Encuestas sin cierre, resultados "siempre" o "al cerrar", y voto cambiable: el backend los acepta, pero Q2 y Q3 los dejan fijos.
- Imágenes en las opciones.
- Borradores de encuestas.

## Dependencias

- `POST /api/v1/polls` en `asinko-app` dev. Se verifica con `pnpm api:smoke`, que solo hace `GET`, así que la creación se prueba a mano contra dev.
- Q5 y Q6: respondidas con el código del backend. Los largos de Q6 pasan al contrato con Eugenio.
- **P-067, la descripción de la encuesta** (Q9). Hasta que el backend la implemente, se mockea. Con `API_MOCKS=true` se guarda y se ve; contra `dev`, el backend ignora el campo (no valida lo que no conoce, verificado en su código el 2026-12-17): la encuesta se crea sin descripción y no falla.
