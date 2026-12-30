# Columna izquierda: Recientes, Moderación y secciones que se recuerdan — Requirements

> **Estado:** aprobado por Juan el 2026-12-28 ("si"); implementado el mismo día.
> **Fuente:** Juan (2026-12-28), "qué mejoras traerías de Reddit" → "hagamos las 3". Respuestas del mismo día:
>
> - **Recientes**, **arriba** de todo como en Reddit. Lo dibuja el servidor desde una cookie (sin saltos) y una pieza cliente diferida lo actualiza al navegar.
> - **Moderación**: los grupos que moderás **pasan** a su propia sección, arriba de Grupos (no se repiten).
> - **Secciones plegadas**: se recuerdan **por dispositivo**, en una cookie.
>
> Se apoya en `specs/sidebar-priority` (reparto del alto), que todavía no está en `develop`: esta rama sale de la suya.

## Objetivo

Que la columna izquierda funcione como la de Reddit: volver en un toque a lo último que visitaste, tener a mano lo que moderás, y que quede como la dejaste.

## Criterios de aceptación

### Recientes

- [x] **SS-01** Con sesión, la primera sección de la columna es **Recientes**: los grupos y activos cuyas páginas visitaste (`/hub/{slug}`, `/asset/{symbol}`), el último primero, hasta 5. Cada fila es como las de Grupos y Activos (avatar y nombre) y lleva a su página.
- [x] **SS-02** Se registra al abrir la página de un grupo o un activo. Volver a uno que ya estaba lo sube y actualiza su nombre y su foto. Un grupo que no existe (404) no se registra. No se registran perfiles ni canales personales.
- [x] **SS-03** Al cargar cualquier página, Recientes ya viene dibujada desde el servidor, sin saltos. Al navegar dentro del sitio (sin recargar) se actualiza sola: visitás `#macro`, volvés al Home y `#macro` ya está primero.
- [x] **SS-04** Se guarda en el navegador, en una cookie, sin pedidos extra al backend. La lista es de la cuenta: al entrar con otra, salir o crear una, empieza vacía. Sin nada visitado, la sección no se muestra.
- [x] **SS-05** Sin sesión no hay Recientes (la columna es la invitación, `specs/guest-sidebar`).

### Moderación

- [x] **SS-06** Si moderás al menos un grupo, arriba de Grupos aparece **Moderación** con esos grupos (con su etiqueta MOD), y salen de Grupos. Si no moderás ninguno, la sección no está. Si después de sacarlos Grupos queda vacío, muestra solo su encabezado (con "Crear grupo"), sin el texto de "todavía no estás en ningún grupo", que sería falso (_al implementar_).
- [x] **SS-07** Favoritos (estrella) y "more" funcionan igual que en Grupos.

### Secciones que se recuerdan

- [x] **SS-08** Plegar o desplegar una sección (Recientes, Moderación, Grupos, Personas, Activos, Sugeridos) se recuerda en ese dispositivo. Al volver, la página llega desde el servidor con esas secciones plegadas, sin saltos. Vale igual para la columna de desktop y el panel del teléfono.
- [x] **SS-09** Una sección plegada no ocupa alto: lo que libera pasa al reparto (`specs/sidebar-priority` SP-03).

### Reparto del alto

- [x] **SS-10** Orden en la página: Recientes, Moderación, Grupos, Personas, Activos, Sugeridos. Orden de **prioridad** para el alto que sobra: Moderación, Grupos, Recientes, Personas, Activos (los grupos siguen primero). Mínimos y topes: Recientes 1 / 5, Moderación 1 / 10, Grupos 3 / 10, Personas 3 / 6, Activos 3 / 8.
- [x] **SS-11** El mínimo de la columna sube con las secciones nuevas. Se mide en el build y se anota (como `specs/sidebar-fill` § 3). Si con una ventana de 800 px de alto pasa a hacer scroll, se para y se decide con Juan (bajar mínimos o aceptar el scroll). _Medido (2026-12-28, build con mocks): con el demo, que modera un grupo, la columna necesita ~744 px y a 800 px de ventana (739) hace scroll; con Recientes llega a ~826 (ventanas de menos de ~890). **Juan aceptó el scroll** (2026-12-28): no se bajan mínimos; plegar secciones lo alivia (SS-09). Con las filas compactas (SS-14), ~603 px, y ~687 con Recientes: a 800 px ya no hace scroll._

### Filas más compactas (pedido de Juan, 2026-12-28)

- [x] **SS-14** Como Reddit, las filas de la columna son más compactas. Grupos, Moderación y Recientes van en **una línea**: avatar de 32 px (el tamaño del ícono de una comunidad en la columna de Reddit, el que ya usábamos) y handle, con MOD si moderás. Sin la descripción, el post destacado ni la cantidad de miembros. En Recientes, el nombre queda solo para el lector de pantalla, como en Activos. Sugeridos conserva su segunda línea: es lo que ayuda a decidir si unirte. Menos espacio: las filas pasan de 44 a 40 px, sin los 2 px entre filas; entre secciones, 12 px en vez de 16; los separadores, 16 px en vez de 24. _Sin poder abrir Reddit desde el navegador de pruebas: los 32 px y los 40 px son de su columna conocida, a confirmar con Juan. Medido con el build de desarrollo: el mínimo de la columna bajó de ~744 a ~603 px (SS-11). Los tests que dependen del alto pliegan Moderación con la cookie: los grupos que crean otros tests los modera el demo, quedan en el servidor de mocks y Moderación va primera en la fila._

### Calidad

- [x] **SS-15** **Cambio de Juan (2026-12-30):** Recientes pasa al **final** de la columna, justo antes de Recursos (después de Sugeridos): orden en la página Moderación, Grupos, Personas, Activos, Sugeridos, Recientes, Recursos. Cambia el orden de SS-01 y SS-10; la prioridad para el alto, los mínimos y los topes no cambian. Sigue con su "more" / "less" cuando no entra todo (`specs/sidebar-more`).

- [x] **SS-16** **Cambio de Juan (2026-12-30):** una sección sin contenido no se muestra, título incluido: Moderación, Grupos, Personas, Activos, Sugeridos y Recientes. Reemplaza sus estados vacíos (`specs/empty-states`, "You are not in any group yet" y los de Personas y Activos). También si se vacía en el navegador: al unirte a la última sugerencia, Sugeridos se va con su línea. Grupos sin grupos se va con su "+": es el único acceso a crear un grupo, así que quien no tiene grupos llega solo por `/create-group` (aceptado por Juan al elegir; a revisar). Un error sí se muestra (H-19); Recursos queda siempre.

- [x] **SS-12** Textos nuevos en en, es y pt ("Recent", "Moderation"). Cada sección es una región con título, como las demás. Axe sin violaciones en claro y oscuro; la cookie se valida con zod antes de usarla (`security.md`: es input del usuario).
- [x] **SS-13** Presupuesto de JS (`seo.md`, hoy 0,4 KB de margen en `/quiz`): lo que viaja en todas las rutas es mínimo (recordar plegado y el aviso que actualiza Recientes). Lo que dibuja Recientes en el cliente se carga diferido, y lo que registra la visita viaja solo en las páginas de grupo y activo. Si pasa el tope, se para y se decide con el PO. _Medido (2026-12-28, macOS): `/quiz` 206,0 KB, justo en el tope (antes 205,6); un grupo 205,5 (antes 204,4, con lo que registra la visita); el Home 201,6. **Margen: 0 KB en `/quiz`.** Para entrar, la cookie de plegado va sin `secure` ni `samesite` y con las claves separadas por puntos, sin codificar (design § 5)._

## Fuera de alcance

- Recientes sin sesión, y sincronizar entre dispositivos.
- Perfiles y canales personales en Recientes.
- Herramientas de moderación nuevas (cola, mensajes): la sección lista los grupos.
- "Gestionar grupos" y los feeds personalizados (las otras dos ideas de Reddit).
