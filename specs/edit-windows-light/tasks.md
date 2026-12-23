# Ventanas de edición sin el panel oscuro — Tasks

> **Borrador** del 2026-12-23.

Rama: `feature/edit-windows-light`, desde `develop`.

| #   | Tarea                                                                                                               | Criterios           | Test                                                                             | Tamaño | Depende |
| --- | ------------------------------------------------------------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------- | ------ | ------- |
| 1   | `EditPreviewPanel` claro y sin logo, en las tres ventanas; la tarjeta blanca con borde                              | EL-01 a EL-04       | `edit-preview-panel.test.tsx`, tests de las tres ventanas                        | M      | —       |
| 2   | Foto y banner en el formulario en todos los tamaños; sin cámaras en la vista previa; sin "Te falta"                 | EL-05, EL-06, EL-08 | `edit-profile-dialog`, `edit-group-dialog` tests                                 | M      | 1       |
| 3   | `useScrollEdges` y las líneas de cabecera y pie                                                                     | EL-07               | `use-scroll-edges.test.ts`                                                       | S      | —       |
| 4   | Editar widgets vacío: las seis tarjetas, `addWidget`, íconos también en el menú                                     | EL-09 a EL-11       | `edit-widgets-dialog.test.tsx`                                                   | M      | 1       |
| 5   | "Vista previa" / "Editar" por debajo de `lg` en las tres; sin la vista previa chica de Editar grupo; textos         | EL-13 a EL-16       | tests de las tres ventanas en mobile, mensajes                                   | M      | 1, 2    |
| 6   | Descartar verificado en las tres; notas en `edit-group-preview` y `edit-widgets-style`; e2e, axe, peso; ui-reviewer | EL-12, EL-17, EL-18 | `profile-edit`, `community-edit`, `community-widgets` e2e; `performance.spec.ts` | M      | 1 a 5   |

Orden: 1 → 2 y 4; 3 en paralelo → 5 → 6.

| Criterio      | Test                                                         |
| ------------- | ------------------------------------------------------------ |
| EL-01 a EL-04 | `edit-preview-panel.test.tsx`; e2e con axe en claro y oscuro |
| EL-05, EL-06  | tests de Editar perfil y Editar grupo                        |
| EL-07         | `use-scroll-edges.test.ts`                                   |
| EL-08         | tests de Editar perfil y Editar grupo                        |
| EL-09 a EL-11 | `edit-widgets-dialog.test.tsx`; e2e de widgets               |
| EL-12         | tests de descartar de las tres ventanas                      |
| EL-13 a EL-15 | tests de las tres ventanas en mobile; e2e mobile             |
| EL-16         | test de claves de `messages/`                                |
| EL-17, EL-18  | e2e con axe; `performance.spec.ts`                           |
