# Editar grupo con vista previa — Tasks

- [x] **T1 (S)** `GroupPreview`: variante `size` con `cva` y el ✓ en lugar de "Joined"; sale la
      clave `joined`. Tests: las dos variantes y el ✓ (EGP-02, EGP-05, EGP-06).
- [x] **T2 (M)** `edit-group-dialog.tsx`: dos columnas desde `lg`, panel con la vista previa y la
      versión chica arriba por debajo de `lg`; texto `previewLabel` en los tres idiomas. Tests: la
      vista previa sigue lo que se escribe, una imagen elegida y quitada (EGP-01 a EGP-04, EGP-07).
- [x] **T3 (S)** e2e en `community-edit.spec.ts`: la vista previa cambia al escribir en desktop y en
      el teléfono; axe con la ventana abierta en claro y oscuro (EGP-08).
- [x] **T4 (S)** Medir el presupuesto (EGP-09) y anotar en `seo.md` si cambia. Anotar en CE-02 que la
      ventana tiene vista previa.
- [x] **T5 (S)** Banner 5:1 (EGP-10): tamaños compartidos, los dos recortadores, la cabecera, el
      editor de imágenes y las vistas previas, con sus tests. Notas en PP-07 y CG-03.4.
- [x] **T6 (M)** "Editar perfil" con el mismo estilo (EGP-11): `ProfilePreview` con su test, la
      ventana sin barras con el panel, y tests de la vista previa.
- [x] **T7 (S)** Campos rellenos (EGP-12): `FIELD_BOX` en `CountedField`, `CountryField`, links y
      "Abierto a"; dos renglones de mínimo (EGP-18). Tests existentes.
- [x] **T8 (S)** Editar perfil sin rótulos de sección ni la vista previa chica (EGP-14, EGP-15).
      Tests: los rótulos y la vista previa.
- [x] **T9 (M)** Cámaras sobre la vista previa del panel (EGP-13): `ImageCamera` y el selector de
      archivos salen de `ProfileImages`; las vistas previas aceptan una acción sobre el banner y la
      foto. Tests: subir y quitar desde el panel; el foco vuelve a la cámara visible.
- [x] **T10 (S)** Guía y "Te falta" (EGP-16, EGP-17), en los tres idiomas. Tests.
- [x] **T11 (S)** e2e de las dos ventanas, axe en claro y oscuro, y el presupuesto.
