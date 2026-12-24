# "Editar widgets" con el estilo del onboarding — Requirements

> Pedido del PO (2026-12-23): llevar a "Editar widgets" el estilo que ya tienen "Editar grupo" y
> "Editar perfil" (`specs/edit-group-preview`): el de los pasos del onboarding, sin barras ni
> líneas, y **todos los campos rellenos, gris y sin borde**. Parte de `specs/community-widgets`
> (CW-08 a CW-12); lo que no se nombra acá sigue igual (guardar, el conflicto, mover, borrar,
> cerrar con cambios, "Pasar a un widget").
>
> **Aprobada** por el PO el 2026-12-23, con las recomendaciones de Q1 a Q4.

## User stories

- Como moderador, quiero que editar los widgets de mi grupo se vea y se sienta como editar el
  grupo, para que las ventanas de Asinko sean una sola familia.
- Como moderador, quiero ver cómo queda la columna derecha mientras edito un widget, para no tener
  que guardar y mirar la página.

## Criterios de aceptación

### Campos

- [x] **EW-01** Todos los campos de la ventana van **rellenos** (`FIELD_FILLED`, el de
      `EGP-12`): gris `bg-surface` sin línea; el borde aparece al escribir o en rojo con un error.
      Incluye título, texto, cada regla y su descripción, el texto y el link de cada botón, el
      buscador de grupos, la descripción y el link de cada imagen, y los campos de un evento
      (fecha, hora, lugar, link). Los textos largos arrancan con dos renglones y crecen (EGP-18).
- [x] **EW-02** Cada ítem de una lista (regla, botón, evento, imagen) **sin caja con borde**: su
      nombre ("Botón 1") con la ✕ a la derecha y sus campos debajo; entre un ítem y otro, más aire.
      Los campos rellenos ya marcan dónde escribir.
- [x] **EW-03** En la lista de widgets, cada fila es una **caja gris sin borde** (`bg-surface`,
      como las opciones del onboarding), con el mismo contenido de hoy (manija, nombre, tipo,
      flechas, ›). "Detalles de la comunidad" se distingue por el pin y el texto "Siempre primero",
      sin flechas ni ›. Un widget que el servidor rechazó, con el borde rojo y su mensaje, como hoy.

### Ventana

- [x] **EW-04** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ **Sin barras ni líneas**: sin la línea bajo la cabecera ni sobre los botones. El
      título grande (el de "Editar grupo", 28 px en negrita) con una línea debajo: - En la lista: "Editar widgets" y "La columna derecha de #handle". - En el formulario de un widget: el tipo ("Botones") y su descripción del menú "Agregar
      widget" ("Hasta 10 botones a sitios o comunidades"). Arriba del título, "← Atrás".
- [x] **EW-05** Los botones de la ventana **abajo, fuera del scroll**, como "Editar grupo": - En la lista: el contador y "Agregar widget" a la izquierda; Cancelar (píldora gris) y
      Guardar (negra) a la derecha. En el teléfono, en dos renglones si no entran. - En el formulario: "Eliminar widget" (rojo, sin fondo) a la izquierda y **Listo** a la
      derecha. Listo deja de estar arriba.
- [x] **EW-06** El fondo detrás de la ventana, **sólido** como en "Editar grupo" (`overlay="solid"`).

### Vista previa

- [x] **EW-07** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ Desde `lg` (1024 px), la ventana es más ancha y tiene dos columnas: la de la
      izquierda con todo lo de hoy y, a la derecha, el **panel oscuro** de "Editar grupo" con el
      logo, "Así se ve tu columna" y la **columna derecha tal como va a quedar**: "Detalles de la
      comunidad" y los widgets en su orden.
- [x] **EW-08** La vista previa **sigue lo que se edita**: en la lista, el orden, lo agregado y lo
      borrado; en un formulario, el widget mientras escribís, sin esperar a "Listo". El widget que
      se edita, marcado en el panel (un contorno), y el panel se mueve hasta él.
- [x] **EW-09** El cuerpo de un widget de **texto** se muestra como texto plano con sus saltos de
      línea, sin Markdown (Q3). Una imagen recién subida, con su imagen; un botón o un evento con
      un link inválido, sin link. Nada en la vista previa se puede tocar.
- [x] **EW-10** _(Cambia con `specs/edit-windows-light`, 2026-12-23.)_ Por debajo de `lg`, **sin vista previa** (Q2): el formulario ocupa la pantalla.

### Generales

- [x] **EW-11** La vista previa es decorativa para el lector de pantalla salvo su nombre (una
      `section` con `aria-label`): no se anuncia en cada tecla. Todo con teclado, como hoy; el
      foco al pasar de la lista a un formulario y de vuelta, como hoy (CW-08).
- [x] **EW-12** Mobile first a 360 px sin scroll horizontal. Axe sin violaciones en claro y
      oscuro, con la ventana abierta en la lista y en un formulario, en desktop y en el teléfono.
- [x] **EW-13** Presupuesto de JS (`seo.md`, 205 KB): la ventana se carga diferida; la primera carga
      de un grupo no debería cambiar. Se mide igual.

## Fuera de alcance

- "Pasar a un widget" en la columna derecha de desktop, que hoy no aparece (la columna es otra
  ruta y queda fuera del contexto de la ventana): es un bug aparte, en su rama `fix/`.
- La ventana de confirmar (cerrar con cambios, eliminar widget): la de shadcn, como en las otras.
- Cambiar qué se puede editar de cada widget.

## Preguntas

- **Q1 — ¿Vista previa o solo el estilo?** El estilo del onboarding en "Editar grupo" es, sobre
  todo, el panel oscuro con la vista previa. **Recomendado:** con vista previa desde `lg`
  (EW-07 a EW-09). Sin ella, la ventana queda angosta y solo cambian los campos y las barras.
- **Q2 — ¿Y en el teléfono?** En "Editar grupo" la versión chica muestra la cabecera; acá sería la
  columna entera, más alta que la pantalla. **Recomendado:** sin vista previa por debajo de `lg`
  (EW-10).
- **Q3 — ¿Por qué el texto sin Markdown?** El Markdown se dibuja en el servidor
  (`PostMarkdown`, `server-only`) para no mandar `react-markdown` al navegador (`libraries.md`).
  Llevarlo a la ventana sumaría la librería a su carga diferida. **Recomendado:** texto plano en la
  vista previa (EW-09); al guardar, la página lo muestra con formato.
- **Q4 — ¿"Listo" abajo?** Hoy está arriba a la derecha, como Reddit. Con el estilo de "Editar
  grupo", la acción principal va abajo a la derecha, donde está "Guardar" en la lista.
  **Recomendado:** abajo (EW-05), así las dos vistas tienen la acción en el mismo lugar.

## Dependencias

- `specs/edit-group-preview` (EGP-01, EGP-03, EGP-12, EGP-18): el panel, la tipografía y los campos.
- `specs/community-widgets`: la ventana, los formularios y los cuerpos de los widgets.
