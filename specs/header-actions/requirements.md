# Acciones de la cabecera — Requirements

> Pedido del PO (2026-12-22): la cabecera de un grupo junta demasiados botones. Un moderador ve siete
> (crear post, editar grupo, editar widgets, favorito, unido y compartir), todos del mismo peso.

## User stories

- Como miembro de un grupo, quiero ver a mano solo lo que uso seguido (publicar, mi membresía y
  compartir), para que la cabecera no compita con el contenido.
- Como moderador, quiero encontrar las herramientas del grupo juntas en un solo lugar.

## Criterios de aceptación

- [x] **HA-01** A la vista, en este orden: **Crear post**, la membresía (**Unirse**, **Unido** o
      **Moderador principal**), **Compartir** y **"⋯"**. Compartir queda afuera del menú: es lo más
      importante para que crezca un grupo (PO, 2026-12-22).
- [x] **HA-01b** Siendo miembro, la membresía es un **✓** en un botón redondo, sin texto: más simple
      y ocupa menos que "Unido" (PO, 2026-12-22). Su nombre accesible y su globo de ayuda dicen qué
      es y qué hace ("Sos miembro de #grupo. Tocá para salir"); tocarlo pide confirmación para salir,
      como hoy. Lo mismo al seguir un perfil o un activo ("Seguís a @persona"). Al moderador
      principal, que no puede salir, el ✓ le explica por qué en el globo y, al tocarlo (el teléfono
      o el teclado, donde no hay globo), debajo, hasta que el foco se va; no abre nada (2026-12-22).
- [x] **HA-02** El **"⋯"** trae **Agregar a favoritos** / **Quitar de favoritos** (solo miembros, como
      hoy: CP-06) y, para un moderador, un separador y **Editar grupo** y **Editar widgets**.
- [x] **HA-03** Sin nada para mostrar (alguien que no es miembro ni moderador), el "⋯" no aparece.
- [x] **HA-04** Lo mismo en las tres cabeceras: grupo, activo y perfil. En el perfil propio,
      **Editar perfil** sigue a la vista, en lugar de la membresía.
- [x] **HA-05** Editar grupo y Editar widgets abren las mismas ventanas que hoy. Al cerrarlas, el
      foco vuelve al "⋯".
- [x] **HA-06** El menú se maneja con teclado (flechas, Enter, Escape) y tiene nombre accesible
      ("Más acciones de #grupo"). El "⋯" lleva su globo de ayuda (`HoverHint`).
- [x] **HA-07** Presupuesto de JS: ninguna ruta pasa el tope. El menú se carga al primer uso. El PO subió el tope a 244 KB (2026-12-22, ver `design.md`).
- [x] **HA-08** A 360 px las acciones entran en una fila sin scroll horizontal.

## Fuera de alcance

- Las tarjetas del feed y las tarjetas al pasar el mouse: siguen con su botón Unirse.
- Herramientas de moderación nuevas (miembros, reportes).

## Dependencias

- Reemplaza la ubicación de la estrella de CP-06 (`specs/community-pages`), del botón de CE-01
  (`specs/community-edit`) y del de CW-08 (`specs/community-widgets`). Esos specs se actualizan en
  el mismo PR.
