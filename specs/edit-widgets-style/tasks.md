# "Editar widgets" con el estilo del onboarding — Tasks

- [x] **T1 (S)** Campos rellenos (EW-01): `look="filled"` en los `CountedField` de los seis
      formularios y `FIELD_FILLED` en los campos sueltos; dos renglones de mínimo. Tests existentes.
- [x] **T2 (S)** `ListItem` sin caja y filas grises en `WidgetList` (EW-02, EW-03). Tests: la fila
      rechazada sigue marcada.
- [x] **T3 (M)** La ventana sin barras: título grande con subtítulo, "← Atrás" arriba, botones
      abajo, "Listo" abajo, fondo sólido (EW-04 a EW-06); textos en los tres idiomas. Tests: títulos
      de las dos vistas, Listo envía el formulario, el foco como hoy.
- [x] **T4 (M)** `draftToWidget` con su test; `Body` a su archivo; `widgets-preview.tsx` con su test
      (orden, link inválido sin link, texto plano) (EW-07, EW-09).
- [x] **T5 (M)** Panel desde `lg` con la vista previa en vivo: los formularios avisan sus cambios, el
      widget en edición marcado (EW-07, EW-08, EW-10, EW-11). Tests: escribir un título cambia la
      vista previa; Atrás sin Listo la devuelve.
- [x] **T6 (S)** e2e en `community-widgets.spec.ts`: la vista previa cambia al escribir en desktop y
      no está en el teléfono; axe en claro y oscuro, lista y formulario (EW-12).
- [x] **T7 (S)** Medir el presupuesto (EW-13) y anotarlo en `seo.md` si cambia; nota en CW-08 de
      `specs/community-widgets`. `ui-reviewer` antes de cerrar.

## Criterios → tests

| Criterio      | Test                                                             |
| ------------- | ---------------------------------------------------------------- |
| EW-01         | formularios `*.test.tsx` (clase rellena), e2e axe                |
| EW-02, EW-03  | `form-parts.test.tsx`, `widget-list.test.tsx`                    |
| EW-04 a EW-06 | `edit-widgets-dialog.test.tsx`                                   |
| EW-07 a EW-09 | `widgets-preview.test.tsx`, `widget-drafts.test.ts`, e2e desktop |
| EW-10         | e2e teléfono                                                     |
| EW-11, EW-12  | `edit-widgets-dialog.test.tsx`, e2e axe                          |
| EW-13         | `e2e/performance.spec.ts`                                        |
