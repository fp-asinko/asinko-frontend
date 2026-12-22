# Favoritos en grupos, personas y activos — Requirements

> **Estado:** aprobado por el PO el 2026-10-28 ("dale"): la estrella como Reddit, sin una sección aparte, también para personas y activos. Se trabajó local y se subió a `develop` el 2026-10-28, a pedido del PO.
>
> **Fuente:** el backend (`asinko-app` dev), revisado en su código:
>
> - el favorito vive en la membresía (`isFavorite`), con `PUT` y `DELETE /api/v1/communities/{slug}/favorite`, para cualquier comunidad de la que seas miembro;
> - un activo es una comunidad `SYSTEM_ASSET`;
> - seguir a una persona es ser miembro de su canal personal (`PERSONAL_CHANNEL`, con slug igual a su username y `createdByProfileId` igual a su id);
> - `GET /communities?mine=true` trae todas tus membresías, con `viewerIsFavorite`, favoritas primero.

## Criterios de aceptación

- [x] **FV-01** En la columna izquierda, cada lista (Grupos, Personas, Activos) muestra **primero los favoritos**, cada uno con una **estrella gris oscuro** junto al nombre (negra hasta el 2026-10-29).
- [x] **FV-02** Al pasar el mouse por una fila de Grupos o Personas (o con el foco del teclado), aparece a la derecha la estrella para **marcar o desmarcar** el favorito. Se ve al instante y la lista se reordena después. En **Activos**, la estrella va en la esquina de la tarjetita, chica y sin fondo: gris oscuro y fija si es favorito, vacía al pasar el mouse si no (PO, 2026-10-28). La tarjeta de la página que se ve se marca con fondo gris, no con borde. _Nota (`specs/sidebar-assets-list`, PO 2026-11-12): los mosaicos pasaron a filas de lista; la estrella de Activos va ahora al lado de la fila, como en Personas (llena y siempre visible si es favorito, vacía solo con hover o foco)._ _Nota (PO, 2026-12-22): la estrella vacía se ve siempre en las tres listas, como en el teléfono, no solo con hover o foco._
- [x] **FV-03** En la página de un perfil que seguís, al lado de "Siguiendo", aparece la estrella de favorito, como en un grupo y en un activo. Cambia CP-12 de `specs/community-pages`, que la sacaba. En tu propio perfil, nada. _Desde `specs/header-actions` (PO, 2026-12-22): en las tres cabeceras el favorito va en el "⋯"._
- [x] **FV-04** Sin sesión no hay estrellas. Si falla, vuelve como estaba y lo dice, como la estrella de la cabecera.
- [x] **FV-06** Al marcar o desmarcar un favorito, la lista se reordena **al instante** y cada fila **se desliza** a su nuevo lugar (unos 250 ms, salida suave). No espera a que vuelvan los datos. Va en Grupos, Personas y Activos (PO, 2026-10-28). Con "reducir movimiento", se reordena sin animar.
- [x] **FV-05** **Accesibilidad:**
  - la estrella es un botón con nombre ("Add maria to favorites" o "Remove maria from favorites") y `aria-pressed`;
  - la estrella de la fila es decorativa, y el lector de pantalla la oye en el nombre del botón;
  - axe sin violaciones en claro y oscuro;
  - presupuesto de JS dentro de 240 KB.

## Fuera de alcance

- Una sección "Favoritos" aparte.
- Favoritos de algo de lo que no sos miembro (el backend responde `404 NOT_MEMBER`).
