# Búsqueda — Requirements

> **Estado:** aprobado por el PO el 2026-12-06 ("si"), con Q2–Q7 como se proponen. **Cerrado el 2026-12-07** (MVP-145), con los cambios del PO anotados en `design.md` (columna derecha, alineación y secciones vacías). Pedido el 2026-12-06: una sola spec, con el estilo del buscador de Reddit en la web, y en mobile también como Reddit.
>
> Fuente: MVP-145 (front, con el diseño decidido el 2026-10-15) y MVP-193 (backend, hecho). Referencia de interacción: el buscador de reddit.com en desktop y en mobile web. Referencia visual: la pantalla de búsqueda del prototipo (`SearchScreen` en `docs/references/prototype.html`), con los tokens de siempre.

## Objetivo

Encontrar activos, grupos, personas y contenido desde la barra de arriba. Hoy el buscador de la barra y la lupa de la barra inferior dicen "Próximamente" (H-26).

## Cómo lo hace Reddit (web, 2026-12)

- **Desktop:** la píldora de la barra de arriba, al tocarla, se abre en un panel pegado debajo, del mismo ancho. Vacía, muestra las búsquedas recientes, cada una con una X para borrarla. Mientras escribís, muestra las comunidades y las personas que coinciden y, al final, "Buscar «q»". Esc cierra el panel. Enter lleva a la página de resultados, con la búsqueda escrita en la barra y pestañas arriba.
- **Mobile web:** la lupa de la barra abre una pantalla completa con una flecha para volver y el campo arriba, con el foco puesto. Abajo van las recientes o las coincidencias, igual que en desktop. Enter lleva a la página de resultados, con las pestañas como píldoras que se deslizan.

## Lo que ya está decidido (MVP-145, 2026-10-15)

- La vista previa muestra activos, grupos y usuarios con link directo, y una última fila "Buscar «q» en posts". Sin contenido en la vista previa.
- `$`, `@` y `#` al principio limitan la vista previa a activos, usuarios o grupos.
- La página de resultados tiene las pestañas Todo, Grupos, Usuarios, Activos y Posts. No muestra conteos.
- Los resultados de un activo (`$TICKER`) muestran la tarjeta del activo y lo relacionado.
- Vacío, solo muestra las búsquedas recientes del dispositivo. No hay sugerencias ni tendencias en el MVP.

## Lo que hace el backend (`asinko-app`, `origin/dev` `28d2c47`, 2026-12-06)

`GET /api/v1/search` es público. Su código está en `apps/web/src/lib/api/search.ts`.

- **Sin `type`:** vista previa de los cuatro tipos (`assets`, `communities`, `users`, `content`), hasta 10 de cada uno.
- **Con `type=asset|community|user|content`:** ese tipo solo, de a 20, con `cursor` y `nextCursor`. Siempre vienen las cuatro claves.
- **`type=content&asset={id}`:** lo que menciona el activo, las tesis sobre él y lo publicado en su grupo. Ahí `q` puede ir vacío. `kind=POST,THESIS,POLL` es opcional.
- **Coincidencias:** sin acentos ni mayúsculas. El orden es exacto, después empieza con, después contiene. El contenido va del más nuevo al más viejo.
- **Una sola letra:** busca solo por prefijo y no busca contenido.
- **Grupos:** solo los públicos y los del sistema. No trae los canales personales ni los grupos de un activo.
- **Bloqueos:** con sesión, excluye a quienes bloqueaste o te bloquearon, en las dos direcciones.
- **Forma de cada tipo:**
  - un activo, la misma que `GET /assets`;
  - un grupo: `{ id, slug, name, type, avatarUrl, memberCount }`;
  - un usuario: `{ id, username, displayName, avatarUrl, accuracyRate }`;
  - el contenido, la misma que el feed.
- **Errores:** no devuelve errores; lo inválido se ignora.
- **Snapshot desactualizado:** el contrato de `docs/references/api/E04-feed-y-descubrimiento.md` es anterior a MVP-193. Se actualiza en esta spec.

## Preguntas

| #   | Pregunta                                                                                                                                   | Recomendación                                                                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | ¿Una spec o dos?                                                                                                                           | **Una** (PO, 2026-12-06), con las cuatro partes en orden en `tasks.md`.                                                                                                                                                     |
| Q2  | ¿Qué pestaña abre primero: Todo (MVP-145) o Posts (Reddit)?                                                                                | **Todo**, como decidió MVP-145. Asinko busca cuatro cosas distintas (activos, grupos, personas y contenido) y Todo muestra un poco de cada una. Reddit abre en Posts porque busca casi solo eso.                            |
| Q3  | ¿Las recientes guardan solo lo buscado, o también lo que abriste (Reddit guarda la comunidad o el perfil que visitaste desde el buscador)? | **Las dos, como Reddit.** Una búsqueda se guarda como texto, con la lupa; un activo, un grupo o una persona abiertos desde el buscador, con su avatar. Hasta 8 en total, cada una con su X, y "Borrar historial" (MVP-145). |
| Q4  | ¿Tendencias ("Trending today" de Reddit)?                                                                                                  | **No** en el MVP (MVP-145: sin hub de descubrimiento). Vacío y sin recientes, el panel dice qué se puede buscar y los prefijos `$` `#` `@`.                                                                                 |
| Q5  | ¿Buscar dentro de un grupo (la píldora "r/grupo" que Reddit pone en el campo)?                                                             | **No.** El backend no filtra por grupo. Dentro de un grupo ya está la búsqueda en sus comentarios.                                                                                                                          |
| Q6  | ¿En qué orden van las secciones de la vista previa?                                                                                        | **Activos, grupos, usuarios**, hasta 3 de cada uno sin prefijo y hasta 8 con prefijo. Es el orden de MVP-145. Los activos van primero porque son lo más buscado en una red de finanzas.                                     |
| Q7  | ¿Cómo es la URL?                                                                                                                           | **Traducida, como pide `i18n.md`:** `/en/search`, `/es/buscar`, `/pt/busca`, con `?q=&type=` o `?asset=` en inglés en los tres idiomas. `type` vale `assets`, `groups`, `users` o `posts`; sin `type`, es Todo.             |

## User stories

- Como usuario, quiero buscar un ticker, un grupo o una persona desde cualquier página y llegar a su página en dos toques.
- Como usuario, quiero ver todo lo que se publicó sobre un activo, para leer las tesis y las opiniones antes de decidir.
- Como usuario, quiero buscar una palabra en los posts, las tesis y las encuestas.
- Como usuario, quiero repetir una búsqueda reciente sin escribirla de nuevo.

## Criterios de aceptación

### El buscador en desktop (desde `md`)

- [x] **SR-01** La píldora de la barra de arriba deja de decir "Próximamente": es un campo de búsqueda (`role="combobox"`, con un rótulo accesible). Al tocarlo o enfocarlo, se abre un panel pegado debajo, del mismo ancho, como en Reddit.
- [x] **SR-02** Vacío, el panel muestra las recientes (SR-14). Sin recientes, muestra una línea que dice qué se puede buscar y los prefijos `$` `#` `@` (Q4).
- [x] **SR-03** Al escribir, el panel muestra la vista previa (SR-06). Una X dentro del campo borra lo escrito y deja el foco en el campo.
- [x] **SR-04** Esc cierra el panel y deja el foco en el campo; un segundo Esc saca el foco. Tocar fuera del panel lo cierra.

### El buscador en mobile (< `md`)

- [x] **SR-05** La lupa de la barra de arriba y la de la barra inferior abren una pantalla completa, como Reddit en mobile:
  - arriba, una flecha para volver y el campo, con el foco puesto y el teclado abierto;
  - abajo, lo mismo que el panel de desktop.
  - La flecha, o el botón Atrás del sistema, cierra la pantalla y deja el foco en la lupa que la abrió.

### La vista previa

- [x] **SR-06** Mientras se escribe, después de ~200 ms sin teclear, la vista previa muestra tres secciones en este orden: activos, grupos y usuarios (Q6). Cada fila es un link a su página:
  - **activo:** logo, `$SÍMBOLO` y nombre;
  - **grupo:** avatar, `#slug` y miembros;
  - **usuario:** foto, nombre visible y `@usuario`, y si tiene, su accuracy.

  Una sección sin coincidencias no se muestra.

- [x] **SR-07** La última fila siempre es "Buscar «q» en posts", con la lupa, y lleva a la pestaña Posts de los resultados.
- [x] **SR-08** Un pedido viejo nunca pisa a uno nuevo. Si el usuario sigue escribiendo, la respuesta anterior se descarta y se muestra solo la de lo último escrito.
- [x] **SR-09** Un prefijo al principio limita la vista previa a un tipo:
  - `$` a activos, `#` a grupos y `@` a usuarios, con hasta 8 filas.
  - El prefijo se saca de `q` antes de pedir.
  - Un prefijo solo, sin texto, muestra una línea que dice qué busca.
- [x] **SR-10** Con las flechas se recorren las filas y la búsqueda sigue en el campo (`aria-activedescendant`). Enter abre la fila marcada.

  Sin fila marcada, Enter:
  - `$` + un símbolo que coincide exacto abre los resultados de ese activo (SR-19);
  - `#` o `@` + una coincidencia exacta va al grupo o a la persona;
  - en cualquier otro caso, abre la página de resultados en Todo.

  Con el campo vacío, Enter no hace nada.

- [x] **SR-11** Mientras carga la primera respuesta, las filas muestran un esqueleto. Si la búsqueda falla, el panel lo dice y la fila "Buscar «q» en posts" sigue andando.
- [x] **SR-12** El número de resultados se anuncia al lector de pantalla con una región `aria-live` educada, sin robar el foco.
- [x] **SR-13** Elegir una fila cierra el panel o la pantalla completa.

### Recientes

- [x] **SR-14** Las recientes guardan dos cosas (Q3), y lo más nuevo va primero:
  - las búsquedas hechas con Enter o desde "Buscar «q» en posts", con la lupa;
  - los activos, grupos y personas abiertos desde la vista previa, con su avatar.

  Hay hasta 8, sin repetidas.

- [x] **SR-15** Cada reciente tiene una X para borrarla (con nombre accesible: "Borrar «q» de las recientes"), y abajo de todo va "Borrar historial".
- [x] **SR-16** Las recientes viven solo en este navegador, guardadas en el almacenamiento local, sin pasar por el servidor. Si el navegador no deja guardar (modo privado), el buscador anda igual, sin recientes. Lo guardado se valida al leerlo: si está roto, se descarta.

### La página de resultados

- [x] **SR-17** La página de resultados está en `/{locale}/search` (traducida, Q7).
  - Tiene el H1 "Resultados de «q»" y la búsqueda escrita en el campo de la barra.
  - Arriba van las pestañas Todo, Activos, Grupos, Usuarios y Posts, como píldoras (las de mobile se deslizan, como Reddit).
  - La pestaña va en la URL (`?type=`), así que se comparte y vuelve con "atrás".
- [x] **SR-18** Cada pestaña:
  - **Todo:** una sección por tipo con lo que trajo la vista previa del backend (hasta 3 activos, 3 grupos y 3 usuarios, y hasta 10 posts). Cada sección tiene "Ver todo →" a su pestaña, y la que no tiene resultados no se muestra.
  - **Activos, Grupos y Usuarios:** listas de filas como las de la vista previa, más grandes. Un grupo puede unirse ahí mismo con `JoinButton`.
  - **Posts:** posts, tesis y encuestas con las tarjetas del feed, según su tipo.

  Las pestañas que no son Todo cargan de a 20 con "Cargar más" (`load-more`).

- [x] **SR-19** La página de resultados de un activo está en `/{locale}/search?asset=AAPL` (y `&exchange=` si el símbolo es ambiguo).
  - Arriba va la tarjeta del activo, con su precio, su variación y un link a la página del activo.
  - Abajo va el contenido relacionado, de a 20.
  - Un símbolo que no existe muestra el estado vacío. Uno ambiguo sin `exchange` muestra los mercados para elegir, igual que el formulario de tesis.
- [x] **SR-20** Sin resultados, cada pestaña muestra un estado vacío que dice qué se buscó y sugiere otra pestaña (`EmptyState`). Si la búsqueda falla, la página muestra un error con "Reintentar" y el resto del sitio sigue andando.
- [x] **SR-21** Sin `q` (y sin `asset`), la página muestra las recientes y el campo enfocado, como el panel vacío. Una sola letra busca activos, grupos y usuarios por prefijo; Posts dice que escribas al menos dos letras.
- [x] **SR-22** Metadata traducida: título "«q» — Búsqueda en Asinko". Va con `noindex`, porque una página de resultados no se indexa. Canonical y `hreflang` como toda ruta (`seo.md`).

### Seguridad y datos

- [x] **SR-23** El navegador no llama a la API: la vista previa va por una Server Action y la página la arma el servidor. `q` se valida con zod (hasta 100 caracteres, sin caracteres de control); lo demás se recorta o se ignora. `type`, `cursor`, `asset` y `exchange` también se validan.
- [x] **SR-24** Lo buscado no va a los logs ni a Sentry: un error de búsqueda se reporta por el patrón del endpoint, como todos.
- [x] **SR-25** Funciona sin sesión, porque la búsqueda es pública. Con sesión, el backend excluye a los bloqueados.

### Backend

- [x] **SR-26** `docs/references/api/E04-feed-y-descubrimiento.md` se actualiza al contrato de MVP-193. Se suman los esquemas de la búsqueda al contrato del front, con mocks de la forma real para `API_MOCKS=true`, contra los mismos datos de los fixtures. El smoke test (`pnpm api:smoke`) suma `GET /search`.

### Calidad

- [x] **SR-27** 360 px sin scroll horizontal; todo con teclado (combobox según el patrón de WAI-ARIA); WCAG 2.2 AA con axe, en claro y oscuro y en los tres idiomas.
- [x] **SR-28** Presupuesto de JS (`seo.md`): la barra solo dibuja el campo, que es HTML con poco JavaScript. El panel, la vista previa y las recientes se cargan recién la primera vez que se enfoca el campo o se toca la lupa. Ninguna ruta existente puede pasar el tope (241 KB, que el PO subió a 242 el 2026-12-07 por el buscador; `seo.md`). La página de resultados se suma a `e2e/performance.spec.ts`.
- [x] **SR-29** e2e en mobile y desktop, en los tres idiomas:
  - de la barra a un activo, un grupo y una persona;
  - Enter a los resultados y cambio de pestañas;
  - `$TICKER`;
  - recientes: guardar, borrar una y borrar todas;
  - teclado.

## Fuera de alcance

- Tendencias y sugerencias en el buscador vacío (Q4).
- Buscar dentro de un grupo (Q5).
- Buscar en comentarios desde este buscador: ya existe dentro de cada post.
- Ordenar o filtrar por fecha los resultados de Posts (el backend ordena por fecha).
- Conteos de resultados (MVP-145).
- Sincronizar las recientes entre dispositivos.

## Dependencias

- MVP-193 (backend), hecho y en `dev`.
- `JoinButton`, `EmptyState`, `load-more`, las tarjetas del feed y `UserAvatar`, que ya existen.
