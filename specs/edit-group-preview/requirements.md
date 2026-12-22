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

- [x] **EGP-01** Desde `lg` (1024 px), la ventana es más ancha y tiene dos columnas: el formulario a
      la izquierda, con su propio scroll, y a la derecha un **panel oscuro** con la vista previa. El
      título, la ✕ y los botones Cancelar / Guardar quedan donde están, arriba y abajo de las dos.
- [x] **EGP-02** La vista previa es la de crear un grupo (`GroupPreview`, CG-08): banner, foto, handle,
      nombre, descripción, reglas y dominio del sitio web. Cambia mientras escribís, y muestra la
      foto y el banner recortados antes de guardar, o el color del grupo si los quitaste.
- [x] **EGP-03** Arriba de la tarjeta, en el panel, el logo y una línea que dice qué es ("Así lo ven
      los demás"). Sin barras ni líneas, como el onboarding (revisión 1, `design.md § 7`).
      La tarjeta queda fija mientras el formulario se mueve.
- [x] **EGP-04** Por debajo de `lg` (teléfono y tablet), la vista previa va **arriba del formulario y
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

## Dependencias

- `specs/community-edit` (la ventana), `specs/community-create` (`GroupPreview`),
  `specs/header-actions` (el ✓).
