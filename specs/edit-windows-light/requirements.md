# Ventanas de edición sin el panel oscuro — Requirements

> Pedido del PO (2026-12-23): "no me terminan de convencer los modales de edición de perfil, grupo
> y widgets con el estilo onboarding; el fondo negro queda medio raro en la UX/UI, solo habría que
> dejarlo en el de onboarding, y sacarle el logo de Asinko". Después de ver la propuesta: "armá un
> spec con todas".
>
> Cambia lo que piden `specs/edit-group-preview` (EGP-01, EGP-03, EGP-04, EGP-11, EGP-13, EGP-14,
> EGP-17) y `specs/edit-widgets-style` (EW-04, EW-07, EW-10) para **Editar perfil**, **Editar
> grupo** y **Editar widgets**. El onboarding no cambia: conserva su panel oscuro y su logo. Lo que
> no se nombra acá sigue igual (campos rellenos, recorte, guardar, conflicto de widgets).
>
> **Aprobado** por el PO el 2026-12-23, con las propuestas de Q1 a Q3.

## User stories

- Como persona que edita su perfil o su grupo, quiero que la ventana se vea como parte de la página
  y que lo que estoy editando sea lo que más se destaca, no la vista previa.
- Como moderador que arma la columna de su grupo por primera vez, quiero ver qué widgets puedo
  agregar sin abrir un menú escondido.
- Como persona en el teléfono, quiero poder ver cómo queda antes de guardar.

## Criterios de aceptación

### 1. Panel claro y sin logo

- [x] **EL-01** En las tres ventanas, el panel de la vista previa (desde `lg`) deja de ser oscuro:
      fondo gris de superficie (`bg-surface`) y un **borde** que lo separa del formulario, en claro y
      en oscuro.
- [x] **EL-02** Sin el **logo de Asinko** en el panel. Quedan el rótulo ("Así te ven los demás",
      "Así lo ven los demás", "Así se ve tu columna") en gris y la ✕ arriba a la derecha.
- [x] **EL-03** La vista previa va en una **tarjeta blanca con borde** (`bg-background`) sobre el
      panel gris: se lee sola como "así se ve". En Editar widgets, el panel va **blanco** con su
      línea y la columna sin caja: sus tarjetas ya son grises, como en la página (PO, 2026-12-23:
      la caja blanca alrededor quedaba rara).
- [x] **EL-04** El onboarding no cambia (panel oscuro y logo).

### 2. Foto y banner en el formulario

- [x] **EL-05** En Editar perfil y Editar grupo, el editor de foto y banner (`ProfileImages`, el de
      hoy por debajo de `lg`) va **arriba del formulario en todos los tamaños**, con sus botones,
      su menú (subir otra, quitar) y el mismo recorte.
- [x] **EL-06** La vista previa del panel **deja de tener cámaras**: solo muestra, y sigue reflejando
      las imágenes guardadas o recortadas (EGP-02, EGP-11).

### 3. Líneas solo al hacer scroll

- [x] **EL-07** El título y los botones ya quedan fijos fuera del scroll (EGP-01, EF-06, EW-05).
      Ahora, cuando el contenido pasa **por debajo del título** aparece una línea fina bajo la
      cabecera; cuando queda **contenido debajo de los botones**, una línea sobre el pie. Sin scroll,
      sin líneas, como hoy.

### 4. Sin "Te falta"

- [x] **EL-08** Sin la línea "Te falta: titular, ubicación y banner" / "Está todo completo" debajo de
      la vista previa (EGP-17), en perfil y grupo (Q1). El checklist de la página ("Completá tu
      perfil", "Arrancá tu grupo") sigue diciendo qué falta.

### 5. Editar widgets vacío

- [x] **EL-09** Sin widgets (solo "Detalles de la comunidad"), debajo de esa fila la ventana muestra
      los **seis tipos como tarjetas** para elegir (Q3): cada una con su ícono, su nombre y su
      descripción del menú "Añadir widget" ("Hasta 10 botones a sitios web o comunidades."). Tocar
      una abre el formulario de ese tipo, como el menú.
- [x] **EL-10** Con uno o más widgets, las tarjetas se van y queda el botón "Añadir widget" del pie,
      como hoy.
- [x] **EL-11** Las tarjetas son botones de verdad (teclado, foco visible, 44 px de alto como
      mínimo), en una columna en 360 px y en dos desde `sm`.

### 6. Cambios sin guardar

- [x] **EL-12** Ya existe y se mantiene: con cambios sin guardar, cerrar con la ✕, Escape o
      Cancelar pregunta "¿Descartar los cambios?" en las tres ventanas (CE-05, EF-07, CW). Un test
      por ventana lo cubre (si falta alguno, se suma).

### 7. Vista previa en el teléfono y la tablet

- [x] **EL-13** Por debajo de `lg`, en las tres ventanas, la cabecera tiene un botón **"Vista
      previa"** (Q2). Al tocarlo, el cuerpo muestra la vista previa grande en lugar del formulario,
      y el botón pasa a **"Editar"**, que vuelve al formulario con lo escrito intacto y el foco donde
      estaba.
- [x] **EL-14** En Editar grupo se va la vista previa chica de arriba del formulario (EGP-04): la
      reemplaza el botón.
- [x] **EL-15** El botón dice lo que hace ("Vista previa" o "Editar"), sin `aria-pressed`: un
      "Editar" presionado se leería al revés. El cambio de vista
      no pierde el foco.

### Calidad

- [x] **EL-16** Textos nuevos ("Vista previa", "Editar") en en, es y pt.
- [x] **EL-17** Mobile first a 360 px sin scroll horizontal; axe sin violaciones en claro y oscuro,
      con cada ventana abierta en desktop y en el teléfono.
- [x] **EL-18** Presupuesto de JS (205 KB, `seo.md`): las ventanas se cargan diferidas; la primera
      carga del perfil y del grupo no debería cambiar. Se mide igual.

## Fuera de alcance

- El onboarding (EL-04).
- Crear un grupo y crear post: tienen sus propias vistas previas y no usan el panel oscuro.

## Preguntas

| #   | Pregunta                                             | Propuesta                                                                                                                                                          |
| --- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | ¿Sacar "Te falta" del todo o dejar un "3 de 10"?     | Sacarlo del todo: el checklist de la página ya lo dice, y en la ventana se leía como un reproche.                                                                  |
| Q2  | ¿Cómo se ve la vista previa en el teléfono?          | Un botón "Vista previa" en la cabecera que cambia el cuerpo de la ventana, como hace el recorte de una imagen. Apilarla debajo del formulario obliga a bajar todo. |
| Q3  | ¿Tarjetas con todos los tipos cuando no hay widgets? | Sí, las seis, con la descripción del menú. Con widgets, vuelve el menú del pie.                                                                                    |
