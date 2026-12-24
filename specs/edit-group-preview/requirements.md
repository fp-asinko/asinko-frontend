# Editar grupo con vista previa — Requirements

> Pedido del PO (2026-12-22): llevar a "Editar grupo" el estilo de los pasos del onboarding. Eligió
> el **panel con vista previa**: el formulario a la izquierda y, a la derecha, un panel oscuro con la
> cabecera del grupo tal como va a quedar, que cambia mientras escribís. En el teléfono, la vista
> previa va arriba y chica. Parte de `specs/community-edit` (CE-02); lo que no se nombra acá sigue
> igual (guardar, cancelar, errores, recorte de imágenes).

## User stories

- Como moderador, quiero ver cómo va a quedar mi grupo mientras lo edito, para no tener que guardar
  y mirar la página para saber si el banner, la foto o la descripción quedan bien.

## Criterios de aceptación

- [x] **EGP-01** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ Desde `lg` (1024 px), la ventana es más ancha y tiene dos columnas: el formulario a
      la izquierda, con su propio scroll, y a la derecha un **panel oscuro** con la vista previa. El
      título, la ✕ y los botones Cancelar / Guardar quedan donde están, arriba y abajo de las dos.
- [x] **EGP-02** La vista previa es la de crear un grupo (`GroupPreview`, CG-08): banner, foto, handle,
      nombre, descripción, reglas y dominio del sitio web. Cambia mientras escribís, y muestra la
      foto y el banner recortados antes de guardar, o el color del grupo si los quitaste.
- [x] **EGP-03** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ Arriba de la tarjeta, en el panel, el logo y una línea que dice qué es ("Así lo ven
      los demás"). Sin barras ni líneas, como el onboarding (revisión 1, `design.md § 7`).
      La tarjeta queda fija mientras el formulario se mueve.
- [x] **EGP-04** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ Por debajo de `lg` (teléfono y tablet), la vista previa va **arriba del formulario y
      chica**: la foto, el handle, el nombre y la descripción en dos líneas, sin banner (el editor
      de imágenes, justo debajo, ya lo muestra). Se va con el scroll, como el resto del formulario.
- [x] **EGP-05** La vista previa se ve como la cabecera de hoy: siendo moderador, la membresía es el
      ✓ redondo (`specs/header-actions` HA-01b), no la píldora "Joined". Lo mismo en crear un grupo.
- [x] **EGP-06** Un campo inválido no rompe la vista previa: un sitio web que no es un link no muestra
      dominio; un nombre vacío muestra las iniciales "#".
- [x] **EGP-07** La vista previa es decorativa para el lector de pantalla salvo su nombre (una
      `section` con `aria-label`): no se anuncia en cada tecla. Todo con teclado, como hoy.
- [x] **EGP-08** Mobile first a 360 px sin scroll horizontal. Axe sin violaciones en claro y oscuro,
      con la ventana abierta en desktop y en el teléfono.
- [x] **EGP-09** Presupuesto de JS (`seo.md`, 205 KB): la ventana se carga diferida, así que la
      primera carga de un grupo (204,7 KB) no debería cambiar. Se mide igual. _Medido el 2026-12-22 en
      macOS: un grupo, 204,7 KB; el perfil, 204,5; crear un grupo, 188,2._

- [x] **EGP-10** _(PO, 2026-12-22: "cuando hacés un upload de un banner, cropea demasiado… en la
      vista el banner es largo, pero después te lo corta, y luego se pixela")._ El banner se recorta
      y se muestra en la **misma proporción, 5:1**, en todos los tamaños: lo que recortás es lo que
      se ve. Vale para grupos, perfiles y activos (la cabecera es la misma), y para las vistas previas
      de crear y editar. Se exporta a 2400×480, para que no se pixele en una cabecera de 1080 px en una
      pantalla 2x.

- [x] **EGP-11** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ _(PO, 2026-12-22: "llevar el cambio al modal de edición de perfil")._ **Editar
      perfil** con el mismo estilo: sin barras ni líneas, el título grande, y desde `lg` el panel
      oscuro con el logo, "Así te ven los demás" y una vista previa del perfil (`ProfilePreview`:
      banner, foto redonda, nombre o @usuario, @usuario, titular, ciudad y país, y la bio en tres
      líneas) que sigue lo que se escribe y las imágenes guardadas. Por debajo de `lg`, chica arriba
      del formulario (foto, nombre, @usuario y titular). Las secciones van en dos columnas de `md` a
      `lg` y en una al lado del panel (EF-09).

- [x] **EGP-12** _(PO, 2026-12-22: "apliquemos todos", revisión 2)._ **Campos rellenos** en las dos
      ventanas, como crear post y el onboarding (`FIELD_BOX`): gris `bg-surface` sin línea; el
      borde aparece al escribir o en rojo con un error. Incluye el país, los links y "Abierto a".
- [x] **EGP-13** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ Desde `lg`, **foto y banner se editan sobre la vista previa** del panel: una cámara
      sobre el banner y otra sobre la foto, con el mismo menú (subir otra, quitar) y el mismo
      recorte. La columna del formulario queda solo con los campos. Por debajo de `lg`, el editor de
      imágenes sigue arriba del formulario.
- [x] **EGP-14** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ En **Editar perfil**, sin la vista previa chica en el teléfono: repetía lo que muestra
      el editor de imágenes justo debajo. En **Editar grupo** queda (muestra la descripción y el ✓).
- [x] **EGP-15** En **Editar perfil**, sin los rótulos de sección "Perfil" y "Sobre ti", y sin el
      rótulo "Ubicación" arriba de País y Ciudad (queda para el lector de pantalla). "Links" pasa
      a ser el rótulo de su campo, como los demás.
- [x] **EGP-16** La vista previa del perfil sin datos **guía**: sin nombre, "Tu nombre" en gris
      (con el @usuario debajo); sin titular, "Qué analizas" en gris. Desaparecen al escribir.
- [x] **EGP-17** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ Debajo de la vista previa del panel, **qué falta**: "Te falta: titular, ubicación y
      banner". En el perfil, los pasos de "Completá tu perfil" que se hacen en la ventana (foto,
      titular, bio, ubicación, links, "Abierto a", banner); en el grupo, los de "Arrancá tu grupo"
      (imágenes, descripción, reglas). Sigue lo que se escribe. Completo: "Está todo completo".
- [x] **EGP-18** Descripción, Reglas y la bio arrancan con **dos renglones** y crecen con el texto
      (antes, tres fijos de mínimo). El contador ya aparece cerca del límite (PP-05).
- Cerrar con cambios sin guardar ya pedía confirmación en las dos ventanas (CE-05, EF-07): sin
  cambios.

## Fuera de alcance

- Los otros cambios de "Editar grupo" que pidió el PO: van en su propia spec, después de esta.
- Editar el handle (sigue fijo, CE Q2).
- Vista previa de los widgets.

## Preguntas

- **Q1 — ¿De qué color es el panel en el tema oscuro?** En claro, el panel va `bg-primary` (casi
  negro), como el del onboarding. En oscuro, `bg-primary` es casi blanco y el panel encandilaría.
  **Recomendado:** en oscuro, `bg-surface` (un gris apenas más claro que la ventana): sigue siendo un
  panel distinto, sin inventar un token.
- **Q2 — ¿Por qué la versión chica no tiene banner?** En el teléfono, el editor de imágenes va justo
  debajo y ya muestra el banner y la foto a tamaño real; repetirlos ocuparía media pantalla antes del
  primer campo. **Recomendado:** sin banner, como dice EGP-04.

- **Q3 — ¿En qué proporción el banner?** Hasta acá se recortaba en 4:1, pero la cabecera tenía alto
  fijo (96 px en el teléfono, 120 desde `md`) y medía de 3,4:1 (360 px) a 9:1 (desde 1440 px): en
  desktop se veía menos de la mitad del alto recortado, estirado. **Decidido (PO, 2026-12-22):
  5:1 fijo** (teléfono 328×66, desktop 1080×216).

## Dependencias

- `specs/community-edit` (la ventana), `specs/community-create` (`GroupPreview`),
  `specs/header-actions` (el ✓).
